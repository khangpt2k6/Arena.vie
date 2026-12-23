/**
 * Holds the LeetCode format judge for built-in problems, the room harness
 * wrapper and the lucky draw's shuffle to fixed behaviour.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_leetcode.ts
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { SOLUTION_MARK, applyHarness } from '../src/lib/room/harness.ts'
import { shuffleRun } from '../src/lib/shuffle.ts'
import { LARGE_ANSWER_BYTES, buildRunner, caseParams, examplesFor, sameAnswer, withExamples } from '../src/problems/leetcode.ts'
import { stdinExamplesFor } from '../src/problems/formats.ts'
import { diagramFor } from '../src/problems/diagrams.ts'
import { TRACE_MODELS, replay } from '../src/problems/traces.ts'
import { problems } from '../src/problems/index.ts'
import type { LeetCodeDiagram, LeetCodeFunctionLevel, LeetCodeSpec } from '../src/problems/types.ts'
import { runJavaScript } from '../src/lib/runtime/jsHarness.ts'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(detail ? `${name}: ${detail}` : name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

// ------------------------------------------------------------ room harness

// Rooms the old LeetCode import opened still carry a stored driver, and
// grading wraps the candidate's file in it. A hand written problem has none.
check('harness: apply without mark is identity', applyHarness('print(1)', 'x = 1') === 'x = 1')
check('harness: a hand written problem has none, so the file runs as is', applyHarness(null, 'x = 1') === 'x = 1' && applyHarness(undefined, 'y') === 'y')
check('harness: the file lands at the mark', applyHarness(`a\n${SOLUTION_MARK}\nb`, 'x = 1') === 'a\nx = 1\nb')
check('harness: apply keeps dollar signs', applyHarness(`a\n${SOLUTION_MARK}\nb`, "s = '$&'").includes("s = '$&'"))

// ------------------------------------------------------------ shuffle

let shuffleOk = true
let shuffleDetail = ''
for (const count of [3, 12, 38]) {
  for (let pick = 0; pick < count; pick += 1) {
    for (const avoid of [-1, 0, count - 1]) {
      const run = shuffleRun(count, pick, 22, avoid)
      const repeats = run.some((entry, at) => at > 0 && entry === run[at - 1])
      const inRange = run.every((entry) => Number.isInteger(entry) && entry >= 0 && entry < count)
      if (run.length !== 24 || run[22] !== pick || repeats || !inRange || run[0] === avoid) {
        shuffleOk = false
        shuffleDetail = `count ${count} pick ${pick} avoid ${avoid}: ${run.join(',')}`
      }
    }
  }
}
check('shuffle: every run stops on its pick, no title twice in a row', shuffleOk, shuffleDetail)
check('shuffle: a pool of one is that entry throughout', shuffleRun(1, 0, 5).every((entry) => entry === 0))

// ------------------------------------------------------------ practice track format
// The generated runners of src/problems/leetcode.ts, run through the real
// browser harnesses (harness.py under CPython, jsHarness under Node). The
// promise is that both languages print the same bytes for the same answer.

function runHarnessPy(user: string, runner: string, input: string): { ok: boolean; stdout: string; stderr: string } {
  const driver = [
    'import json, sys',
    "sys.path.insert(0, 'src/lib/runtime/py')",
    'import harness',
    'payload = json.loads(sys.stdin.read())',
    "sys.stdout.write(harness.oop_arena_run(payload['user'], payload['runner'], payload['input']))",
  ].join('\n')
  const python = process.platform === 'win32' ? 'py' : 'python3'
  const raw = execFileSync(python, ['-c', driver], {
    input: JSON.stringify({ user, runner, input }),
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  })
  return JSON.parse(raw) as { ok: boolean; stdout: string; stderr: string }
}

{
  const fn = (name: string, params: string[], extra: Partial<LeetCodeFunctionLevel> = {}): LeetCodeSpec => ({
    levels: [
      { kind: 'function', name, params: params.map((param) => ({ name: param, type: 'string' })), returns: 'string', ...extra },
    ],
  })
  const pairs: { name: string; spec: LeetCodeSpec; py: string; js: string; input: string; expected: string }[] = [
    {
      name: 'floats round to 5 places, ties to even, integral floats print as ints',
      spec: fn('f', ['x']),
      py: 'class Solution:\n    def f(self, x: List[int]) -> List[float]:\n        return [1 / 3, 2.0, -0.0, 0.015625, 1e-7, 12345678901.5, 7]',
      js: 'var f = function(x) { return [1 / 3, 2.0, -0.0, 0.015625, 1e-7, 12345678901.5, 7] }',
      input: '[1]',
      expected: '[0.33333,2,0,0.01562,0,12345678901.5,7]',
    },
    {
      name: 'strings, escapes, unicode, booleans and null',
      spec: fn('f', ['s']),
      py: 'class Solution:\n    def f(self, s):\n        return [s, \'a"b\', "c\\\\d", "e\\nf", True, False, None]',
      js: 'var f = function(s) { return [s, \'a"b\', "c\\\\d", "e\\nf", true, false, null] }',
      input: '"héllo ✓ 😀"',
      expected: '["héllo ✓ 😀","a\\"b","c\\\\d","e\\nf",true,false,null]',
    },
    {
      name: 'unordered deep sorts every level the same way',
      spec: fn('f', ['n'], { unordered: 'deep' }),
      py: 'class Solution:\n    def f(self, n):\n        return [[2, 1], [0], ["b", "a"]]',
      js: 'var f = function(n) { return [[2, 1], [0], ["b", "a"]] }',
      input: '3',
      expected: '[["a","b"],[0],[1,2]]',
    },
    {
      name: 'void judges the edited first argument',
      spec: fn('f', ['s'], { returns: 'void' }),
      py: 'class Solution:\n    def f(self, s: List[str]) -> None:\n        s.reverse()',
      js: 'var f = function(s) { s.reverse() }',
      input: '["h","i"]',
      expected: '["i","h"]',
    },
    {
      name: 'prefix judges the first k items of the edited first argument',
      spec: fn('f', ['s'], { returns: 'integer', prefix: true }),
      py: 'class Solution:\n    def f(self, s: List[str]) -> int:\n        s[0] = "z"\n        return 2',
      js: 'var f = function(s) { s[0] = "z"; return 2 }',
      input: '["a","b","c"]',
      expected: '["z","b"]',
    },
    {
      name: 'prefix leaves a stub answer as null',
      spec: fn('f', ['s'], { returns: 'integer', prefix: true }),
      py: 'class Solution:\n    def f(self, s: List[str]) -> int:\n        pass',
      js: 'var f = function(s) {}',
      input: '["a","b","c"]',
      expected: 'null',
    },
    {
      name: 'several parameters, one line each, and the prelude names deque',
      spec: fn('f', ['a', 'b']),
      py: 'class Solution:\n    def f(self, a: str, b: int) -> str:\n        return "".join(deque([a] * b))',
      js: 'var f = function(a, b) { return a.repeat(b) }',
      input: '"ab"\n3',
      expected: '"ababab"',
    },
    {
      name: 'a large answer prints as the same digest',
      spec: fn('f', ['s']),
      py: 'class Solution:\n    def f(self, s):\n        return s * 3000',
      js: 'var f = function(s) { return s.repeat(3000) }',
      input: '"éb"',
      expected: '',
    },
    {
      name: 'design replays the operations on one object',
      spec: {
        levels: [
          {
            kind: 'design',
            className: 'Counter2',
            constructorParams: [{ name: 'start', type: 'integer' }],
            methods: [
              { name: 'bump', params: [], returns: 'void' },
              { name: 'get', params: [], returns: 'integer' },
            ],
          },
        ],
      },
      py: 'class Counter2:\n    def __init__(self, start: int):\n        self.n = start\n    def bump(self) -> None:\n        self.n += 1\n    def get(self) -> int:\n        return self.n',
      js: 'var Counter2 = function(start) { this.n = start }\nCounter2.prototype.bump = function() { this.n += 1 }\nCounter2.prototype.get = function() { return this.n }',
      input: '["Counter2","bump","get","bump","get"]\n[[5],[],[],[],[]]',
      expected: '[null,null,6,null,7]',
    },
  ]
  for (const pair of pairs) {
    const pyRun = runHarnessPy(pair.py, buildRunner(pair.spec, 'python', 1)!, pair.input)
    const jsRun = await runJavaScript({ userCode: pair.js, runnerCode: buildRunner(pair.spec, 'javascript', 1)!, input: pair.input })
    const py = pyRun.stdout.trim()
    const js = jsRun.stdout.trim()
    check(`format: ${pair.name} (python and javascript agree)`, pyRun.ok && jsRun.ok && py === js, `${py} vs ${js} ${pyRun.stderr}${jsRun.stderr}`)
    if (pair.expected) check(`format: ${pair.name} (value)`, py === pair.expected, py)
    else check(`format: ${pair.name} (digest)`, /^"ébéb.* \.\.\. .*\(9002 bytes of JSON, sha256 [0-9a-f]{16}\)$/.test(py), py)
  }

  const missing = runHarnessPy('x = 1', buildRunner(fn('f', ['s']), 'python', 1)!, '"a"')
  check('format: no Solution says so', !missing.ok && /class Solution is not defined/.test(missing.stderr), missing.stderr)
  const lines = runHarnessPy('class Solution:\n    def f(self, s):\n        return s', buildRunner(fn('f', ['s']), 'python', 1)!, '"a"\n"b"')
  check('format: a wrong line count says how many', !lines.ok && /expected 1 input line/.test(lines.stderr), lines.stderr)

  const tolerant: LeetCodeSpec = { ...fn('f', ['x']), tolerance: 1e-3 }
  check('format: exact compare by default', !sameAnswer(fn('f', ['x']), '[1.0001]', '[1]') && sameAnswer(fn('f', ['x']), '[1]\n', '[1]'))
  check('format: tolerance compares numbers', sameAnswer(tolerant, '[1.0001,"a"]', '[1,"a"]') && !sameAnswer(tolerant, '[1.01]', '[1]'))
  const shown = caseParams(fn('f', ['text', 'k']), 1, '"inengineering"\n2')
  check('format: params print as name = value', shown.map((p) => `${p.name} = ${p.value}`).join(', ') === 'text = "inengineering", k = 2')
  const example = examplesFor(fn('f', ['s']), [
    { id: 'a', level: 1, name: 'a', input: '"a<b"', expected: '"x"', sample: true, explanation: 'Because.' },
    { id: 'b', level: 1, name: 'b', input: '"c"', expected: '"y"', sample: false },
  ], 1)
  check(
    'format: examples come from samples, escaped',
    example.includes('Example 1:') && example.includes('s = &quot;a&lt;b&quot;') && example.includes('Because.') && !example.includes('Example 2'),
    example,
  )
  check('format: examples land at the mark', withExamples('<p>a</p><!-- examples --><p>b</p>', 'X') === '<p>a</p>X<p>b</p>')

  // HackerRank samples: a list reads as a list, with its raw stdin folded under it.
  const lists: LeetCodeSpec = {
    levels: [{ kind: 'function', name: 'f', params: [{ name: 'parents', type: 'integer[]' }, { name: 'k', type: 'integer' }], returns: 'integer' }],
  }
  const listed = stdinExamplesFor(lists, [{ id: 'a', level: 1, name: 'a', input: '[-1,0,0]\n2', expected: '5', sample: true }])
  check(
    'format: a stdin sample spells a list out and folds the raw lines',
    listed.includes('parents = [-1, 0, 0]\nk = 2</pre><details class="lc-raw"><summary>Raw stdin (5 lines)</summary>') &&
      listed.includes('3\n-1\n0\n0\n2</pre></details>') &&
      listed.includes('Sample Output 0</strong></p><pre class="lc-example-body">5</pre>'),
    listed,
  )
  const scalars = stdinExamplesFor(fn('f', ['s']), [{ id: 'a', level: 1, name: 'a', input: '"ab"', expected: '"x"', sample: true }])
  check('format: a stdin sample of scalars stays raw', !scalars.includes('<details') && scalars.includes('>ab</pre>'), scalars)
}

// ------------------------------------------------------------ diagrams

{
  const level = (param: string, diagram: LeetCodeDiagram): LeetCodeSpec => ({
    levels: [{ kind: 'function', name: 'f', params: [{ name: param, type: 'string' }], returns: 'string', diagram }],
  })
  const tree = level('root', { kind: 'tree', root: 'root' })
  const drawn = diagramFor(tree, 1, '[2,1]') ?? ''
  const cx = [...drawn.matchAll(/<circle class="dg-node" cx="([\d.]+)"/g)].map((match) => Number(match[1]))
  check('diagram: a left child is drawn left of its parent', cx.length === 2 && cx[1] < cx[0], drawn)
  check('diagram: a half typed case draws nothing', diagramFor(tree, 1, '[2,1') === null)
  const named = level('g', { kind: 'graph', adjacency: 'g' })
  check('diagram: node names are escaped', (diagramFor(named, 1, '{"<b>":["a&b"]}') ?? '').includes('&lt;b&gt;'))
  check('diagram: the example shows the picture', examplesFor(tree, [{ id: 'a', level: 1, name: 'a', input: '[2,1]', expected: '1', sample: true }], 1).includes('<svg'))

  // Every diagram names parameters its level really has, and draws its samples.
  const FIELDS = ['root', 'grid', 'rows', 'cols', 'cells', 'nodes', 'edges', 'from', 'to', 'parents', 'adjacency', 'lanes', 'precedence', 'weights', 'intervals', 'extra', 'points', 'size'] as const
  for (const problem of problems) {
    const spec = problem.leetcode
    if (!spec) continue
    const levels = spec.levels.flatMap((level, index) => (level.kind === 'function' && level.diagram ? [{ level, number: index + 1 }] : []))
    if (!levels.length) continue
    const tests = await problem.loadTests()
    for (const { level, number } of levels) {
      const config = level.diagram as unknown as Record<string, unknown>
      const params = new Set(level.params.map((param) => param.name))
      const used = [
        ...FIELDS.map((field) => config[field]).filter((value): value is string => typeof value === 'string'),
        ...Object.keys((config.highlight ?? {}) as object),
        ...Object.keys((config.marks ?? {}) as object),
        ...((config.ladder ?? []) as string[]),
      ]
      const unknown = used.filter((name) => !params.has(name))
      check(`diagram: ${problem.slug} level ${number} names its own parameters`, unknown.length === 0, unknown.join(', '))
      const samples = tests.filter((test) => test.sample && test.level === number)
      const pictures = samples.filter((test) => diagramFor(spec, number, test.input) !== null)
      check(`diagram: ${problem.slug} level ${number} draws its samples`, pictures.length > 0 && pictures.length >= samples.length - 1, `${pictures.length} of ${samples.length}`)
    }
  }

  // A design picture replays the calls on a model of the problem. The model
  // must answer every case the way the reference did, or its pictures lie.
  // The runners round floats to 5 places and print a large answer as a digest.
  const close = (a: unknown, b: unknown): boolean => {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-5
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => close(item, b[i]))
    return JSON.stringify(a) === JSON.stringify(b)
  }
  const answers = (results: unknown[], expected: string): boolean => {
    const printed = JSON.stringify(results)
    const bytes = Buffer.byteLength(printed)
    if (bytes <= LARGE_ANSWER_BYTES) return close(results, JSON.parse(expected))
    const digest = createHash('sha256').update(printed).digest('hex').slice(0, 16)
    return expected === `${printed.slice(0, 32)} ... ${printed.slice(-32)}  (${bytes} bytes of JSON, sha256 ${digest})`
  }
  for (const problem of problems) {
    const spec = problem.leetcode
    if (!spec) continue
    const levels = spec.levels.flatMap((level, index) => (level.kind === 'design' && level.diagram ? [{ level, number: index + 1 }] : []))
    if (!levels.length) continue
    const tests = await problem.loadTests()
    for (const { level, number } of levels) {
      const model = level.diagram!.model
      check(`trace: ${problem.slug} level ${number} names a model`, TRACE_MODELS.includes(model), model)
      const wrong: string[] = []
      const cases = tests.filter((test) => test.level === number && !test.perf)
      for (const test of cases) {
        const [ops, args] = test.input.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line))
        try {
          if (!answers(replay(model, ops, args).results, test.expected)) wrong.push(test.id)
        } catch (error) {
          wrong.push(`${test.id} (${(error as Error).message})`)
        }
      }
      check(`trace: ${problem.slug} level ${number} model answers all ${cases.length} cases`, wrong.length === 0, wrong.slice(0, 5).join(', '))
      const samples = tests.filter((test) => test.sample && test.level === number)
      const pictures = samples.filter((test) => diagramFor(spec, number, test.input) !== null)
      check(`trace: ${problem.slug} level ${number} draws its samples`, pictures.length === samples.length, `${pictures.length} of ${samples.length}`)
    }
  }
}

// ---- summary
if (failures.length) {
  console.error(`\n${failures.length} leetcode check(s) failed`)
  process.exit(1)
}
console.log('\nall leetcode checks passed')
