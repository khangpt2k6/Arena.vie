/**
 * Holds the LeetCode import's pure logic to fixed behaviour.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_leetcode.ts
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  SOLUTION_MARK,
  applyHarness,
  assembleProblem,
  buildHarness,
  canonicalJson,
  generationMessages,
  parseGeneration,
  exampleOutputs,
  htmlToMarkdown,
  isSupportedType,
  parseQuery,
  parseQuestion,
  parseSignature,
  splitExamples,
  type RawQuestion,
} from '../supabase/functions/_shared/leetcode.ts'
import { fetchQuestion, slugForId } from '../supabase/functions/_shared/leetcodeApi.ts'
import { chatJson } from '../supabase/functions/_shared/llm.ts'
import * as Y from 'yjs'
import { ndjsonReader, seedDocHex } from '../src/lib/room/leetcodeWire.ts'
import { sliceAt, spinTo } from '../src/lib/wheel.ts'
import { advance, initialPipeline, type PipelineAction } from '../src/components/leetcode/pipeline.ts'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(detail ? `${name}: ${detail}` : name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

function throws(run: () => unknown, pattern: RegExp): boolean {
  try {
    run()
    return false
  } catch (error) {
    return pattern.test((error as Error).message)
  }
}

const fixture = JSON.parse(readFileSync('scripts/fixtures/leetcode-1072.json', 'utf8')) as RawQuestion

// ------------------------------------------------------------ parseQuery

const q = (text: string) => JSON.stringify(parseQuery(text))
check('query: bare id', q('1072') === '{"kind":"id","id":"1072"}', q('1072'))
check('query: id with site suffix', q('1072 - LeetCode') === '{"kind":"id","id":"1072"}', q('1072 - LeetCode'))
check('query: hash id', q('#1072') === '{"kind":"id","id":"1072"}')
check('query: leading zeros dropped', q('0001') === '{"kind":"id","id":"1"}', q('0001'))
check('query: id and title', q('1072. Flip Columns') === '{"kind":"id","id":"1072"}')
check(
  'query: url with trailing path',
  q('https://leetcode.com/problems/two-sum/description/') === '{"kind":"slug","slug":"two-sum"}',
  q('https://leetcode.com/problems/two-sum/description/'),
)
check('query: bare slug', q('Two-Sum') === '{"kind":"slug","slug":"two-sum"}')
check('query: empty is null', parseQuery('   ') === null)
check('query: free text is null', parseQuery('two sum please') === null)

// ------------------------------------------------------------ types and signature

check('type: integer[][]', isSupportedType('integer[][]'))
check('type: list<list<string>>', isSupportedType('list<list<string>>'))
check('type: character[]', isSupportedType('character[]'))
check('type: ListNode rejected', !isSupportedType('ListNode'))
check('type: TreeNode[] rejected', !isSupportedType('TreeNode[]'))

const sig = parseSignature(fixture.metaData!)
check('signature: name', sig.name === 'maxEqualRowsAfterFlips', sig.name)
check('signature: params', JSON.stringify(sig.params) === '[{"name":"matrix","type":"integer[][]"}]')
check('signature: returns', sig.returns === 'integer')
check(
  'signature: design problem rejected',
  throws(() => parseSignature('{"classname":"LRUCache","methods":[]}'), /Design problems/),
)
check(
  'signature: ListNode rejected',
  throws(
    () => parseSignature('{"name":"addTwoNumbers","params":[{"name":"l1","type":"ListNode"}],"return":{"type":"ListNode"}}'),
    /ListNode/,
  ),
)
check(
  'signature: void allowed',
  parseSignature('{"name":"reverseString","params":[{"name":"s","type":"character[]"}],"return":{"type":"void"}}').returns === 'void',
)
check('signature: junk rejected', throws(() => parseSignature('not json'), /metadata/))

// ------------------------------------------------------------ examples

const inputs = splitExamples(fixture.exampleTestcases!, 1)
check('examples: three for 1072', inputs.length === 3, String(inputs.length))
check('examples: first input', inputs[0] === '[[0,1],[1,1]]', inputs[0])
check('examples: two params pair up', JSON.stringify(splitExamples('[1,2]\n3\n[4]\n5', 2)) === '["[1,2]\\n3","[4]\\n5"]')
check('examples: ragged count is empty', splitExamples('[1]\n2\n3', 2).length === 0)

check('canonical: compacts arrays', canonicalJson('[1, 2,  3]') === '[1,2,3]')
check('canonical: integral float drops point', canonicalJson('2.00000') === '2')
check('canonical: rounds to 5 places', canonicalJson('0.333333333') === '0.33333')
check('canonical: strings keep quotes', canonicalJson('"abc"') === '"abc"')
check('canonical: junk is null', canonicalJson('abc def') === null)

const outputs = exampleOutputs(fixture.content!)
check('outputs: 1072 answers', JSON.stringify(outputs) === '["1","2","2"]', JSON.stringify(outputs))
check(
  'outputs: newer example-io markup',
  JSON.stringify(
    exampleOutputs('<p><strong>Output:</strong> <span class="example-io">[1,2]</span></p><p><strong>Output:</strong> <span class="example-io">true</span></p>'),
  ) === '["[1,2]","true"]',
)

// ------------------------------------------------------------ markdown

const md = htmlToMarkdown(fixture.content!)
check('markdown: no tags left', !/<\/?[a-z][^>]*>/i.test(md), md.slice(0, 200))
check('markdown: code spans', md.includes('`m x n`'))
check('markdown: entities decoded', md.includes('1 <= m, n <= 300'), md)
// Bold is stripped inside <pre>, so the fence holds plain "Input: ...".
check('markdown: fences for pre', md.includes('```\nInput: matrix = [[0,1],[1,1]]'), md)
check('markdown: list items', /\n- `m == matrix.length`/.test(md))
check('markdown: list items stay one list', md.includes('- `m == matrix.length`\n- `n == matrix[i].length`'), md.slice(-160))
check('markdown: no triple blank lines', !/\n{3,}/.test(md))

// ------------------------------------------------------------ parseQuestion

const parsed = parseQuestion(fixture)
check('question: id and title', parsed.frontendId === '1072' && parsed.title.startsWith('Flip Columns'))
check('question: difficulty', parsed.difficulty === 'Medium')
check('question: starter is the python snippet', parsed.starter.startsWith('class Solution:'))
check('question: examples carry expected', parsed.examples[1].expected === '2')
check('question: paid rejected', throws(() => parseQuestion({ ...fixture, isPaidOnly: true }), /Premium/))

// ------------------------------------------------------------ harness (runs real Python)

function runPy(program: string, stdin: string): { out: string; err: string } {
  const file = join(mkdtempSync(join(tmpdir(), 'lc-')), 'main.py')
  writeFileSync(file, program)
  const python = process.platform === 'win32' ? 'py' : 'python3'
  try {
    const out = execFileSync(python, [file], {
      input: stdin,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    })
    return { out: out.replace(/\r?\n$/, ''), err: '' }
  } catch (error) {
    return { out: '', err: String((error as { stderr?: string }).stderr ?? error) }
  }
}

const REFERENCE_1072 = [
  'class Solution:',
  '    def maxEqualRowsAfterFlips(self, matrix: List[List[int]]) -> int:',
  '        print("debugging on purpose")',
  '        counts = Counter(tuple(x ^ row[0] for x in row) for row in matrix)',
  '        return max(counts.values())',
].join('\n')

const harness1072 = buildHarness(sig, false)
check('harness: carries the mark', harness1072.includes(SOLUTION_MARK))
check('harness: apply without mark is identity', applyHarness('print(1)', 'x = 1') === 'x = 1')
check('harness: a hand written problem has none, so the file runs as is', applyHarness(null, 'x = 1') === 'x = 1' && applyHarness(undefined, 'y') === 'y')
check('harness: apply keeps dollar signs', applyHarness(`a\n${SOLUTION_MARK}\nb`, "s = '$&'").includes("s = '$&'"))
const program1072 = applyHarness(harness1072, REFERENCE_1072)
parsed.examples.forEach((example, index) => {
  const run = runPy(program1072, example.input)
  check(`harness: 1072 example ${index + 1}`, run.out === example.expected, `${run.out} vs ${example.expected} ${run.err}`)
})
check('harness: candidate prints stay out of judged output', runPy(program1072, inputs[0]).out === '1')

const voidSig = parseSignature('{"name":"reverseString","params":[{"name":"s","type":"character[]"}],"return":{"type":"void"}}')
const voidRun = runPy(
  applyHarness(buildHarness(voidSig, false), 'class Solution:\n    def reverseString(self, s):\n        s.reverse()'),
  '["h","e","l","l","o"]',
)
check('harness: void prints the edited first argument', voidRun.out === '["o","l","l","e","h"]', voidRun.out + voidRun.err)

const floatSig = parseSignature('{"name":"avg","params":[{"name":"a","type":"integer[]"}],"return":{"type":"double"}}')
const floatProgram = applyHarness(buildHarness(floatSig, false), 'class Solution:\n    def avg(self, a):\n        return sum(a) / len(a)')
check('harness: integral float prints like an int', runPy(floatProgram, '[2,2]').out === '2')
check('harness: float rounds to 5', runPy(floatProgram, '[1,1,2]').out === '1.33333')

const groupSig = parseSignature('{"name":"groups","params":[{"name":"n","type":"integer"}],"return":{"type":"list<list<integer>>"}}')
const unordered = applyHarness(buildHarness(groupSig, true), 'class Solution:\n    def groups(self, n):\n        return [[2, 1], [0]]')
check('harness: unordered sorts deeply', runPy(unordered, '3').out === '[[0],[1,2]]', runPy(unordered, '3').out)

// ------------------------------------------------------------ model output

const twoSig = parseSignature('{"name":"f","params":[{"name":"nums","type":"integer[]"},{"name":"s","type":"string"}],"return":{"type":"integer"}}')
const fenced = [
  'Sure! Here you go:',
  '```json',
  JSON.stringify({
    reference: '```python\nclass Solution:\n    def f(self, nums, s):\n        return len(nums)\n```',
    inputs: [
      [[1, 2], 'ab'],
      ['[3,4]', '"cd"'],
      [[1, 2], 'ab'],
      [[1], 'x', 'extra'],
      [['nope'], 'x'],
      [[5], 7],
    ],
    unordered: true,
  }),
  '```',
].join('\n')
const gen = parseGeneration(fenced, twoSig)
check('model: strips prose and fences', gen.reference.startsWith('class Solution:'), gen.reference)
check('model: keeps value and string spellings', gen.inputs[0] === '[1,2]\n"ab"' && gen.inputs[1] === '[3,4]\n"cd"', JSON.stringify(gen.inputs))
check('model: drops dupes, wrong arity and wrong types', gen.inputs.length === 2, JSON.stringify(gen.inputs))
check('model: unordered flag', gen.unordered === true)
check('model: no JSON rejected', throws(() => parseGeneration('I cannot help', twoSig), /JSON/))
check(
  'model: no Solution rejected',
  throws(() => parseGeneration('{"reference":"print(1)","inputs":[[[1],"a"]]}', twoSig), /Solution/),
)
check(
  'model: no usable inputs rejected',
  throws(() => parseGeneration('{"reference":"class Solution: pass","inputs":[[1]]}', twoSig), /inputs/),
)

const messages = generationMessages(parsed)
check('prompt: two messages', messages.length === 2 && messages[0].role === 'system')
check('prompt: carries the signature', messages[1].content.includes('maxEqualRowsAfterFlips(matrix: integer[][])'))

const assembled = assembleProblem(parsed, gen, 'test/model')
check('assemble: harness built', assembled.harness.includes(SOLUTION_MARK) && assembled.model === 'test/model')

// ------------------------------------------------------------ client wire

const reader = ndjsonReader<{ n: number }>()
const first = reader.push('{"n":1}\n{"n"')
const second = reader.push(':2}\n\n{"n":3}')
const last = reader.end()
check('ndjson: whole line out, half line held', JSON.stringify(first) === '[{"n":1}]')
check('ndjson: split line joins up', JSON.stringify(second) === '[{"n":2}]')
check('ndjson: unterminated last line flushed on end', JSON.stringify(last) === '[{"n":3}]')
check('ndjson: end twice is empty', reader.end().length === 0)

const hex = seedDocHex('class Solution:\n    pass\n')
check('seed: postgres bytea spelling', hex.startsWith('\\x') && /^[0-9a-f]+$/.test(hex.slice(2)))
const doc = new Y.Doc()
const bytes = new Uint8Array(hex.slice(2).match(/../g)!.map((pair) => parseInt(pair, 16)))
Y.applyUpdate(doc, bytes)
check('seed: round trips into the code text', doc.getText('code').toString() === 'class Solution:\n    pass\n')

// ------------------------------------------------------------ wheel

let wheelOk = true
let wheelDetail = ''
for (const count of [3, 12, 38]) {
  for (let index = 0; index < count; index += 1) {
    for (const from of [0, 17.5, -400, 1234.25]) {
      for (const jitter of [-0.9, 0, 0.9]) {
        const target = spinTo(from, index, count, 5, jitter)
        const lands = sliceAt(target, count)
        const floor = from + 5 * 360
        if (lands !== index || target < floor || target >= floor + 360) {
          wheelOk = false
          wheelDetail = `count ${count} index ${index} from ${from} jitter ${jitter}: target ${target} lands ${lands}`
        }
      }
    }
  }
}
check('wheel: every spin lands on its pick, 5 to 6 turns on', wheelOk, wheelDetail)
check('wheel: zero rotation points at slice 0', sliceAt(0, 12) === 0)
check('wheel: a quarter turn clockwise points at the last quarter', sliceAt(90, 4) === 3)

// ------------------------------------------------------------ pipeline

const walk = (actions: PipelineAction[]) => actions.reduce(advance, initialPipeline())
const happy = walk([
  { step: 'resolve', status: 'start' },
  { step: 'resolve', status: 'done', detail: 'two-sum' },
  { step: 'fetch', status: 'start' },
  { step: 'fetch', status: 'done' },
  { step: 'parse', status: 'start' },
  { step: 'parse', status: 'done' },
  { step: 'generate', status: 'start' },
])
check('pipeline: model is active mid generate', happy.nodes.model === 'active' && happy.nodes.parser === 'done')
check('pipeline: notes carry details', happy.notes.site === 'two-sum')
const failed = advance(happy, { step: 'fail', message: 'no model' })
check('pipeline: failure lands on the active node', failed.nodes.model === 'error' && failed.notes.model === 'no model')
const cached = walk([
  { step: 'resolve', status: 'start' },
  { step: 'resolve', status: 'done' },
  { step: 'cache', status: 'done', detail: 'cached' },
])
check('pipeline: cache hit skips the model', cached.nodes.model === 'skipped' && cached.notes.model === 'cached')
const respin = advance(walk([
  { step: 'resolve', status: 'start' },
  { step: 'resolve', status: 'done' },
  { step: 'fetch', status: 'start' },
  { step: 'fetch', status: 'done' },
]), { step: 'resolve', status: 'start' })
check('pipeline: a new resolve reopens everything after it', respin.nodes.site === 'active' && respin.nodes.graphql === 'idle')
const done = walk([{ step: 'pyodide', status: 'start' }, { step: 'pyodide', status: 'done', detail: '17 cases' }, { step: 'ready' }])
check('pipeline: ready closes the room node', done.nodes.pyodide === 'done' && done.nodes.room === 'done')
check('pipeline: fail with nothing active takes the first idle', advance(initialPipeline(), { step: 'fail', message: 'x' }).nodes.site === 'error')

// ------------------------------------------------------------ network clients, faked

function fake(status: number, body: unknown): typeof fetch {
  return (async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })) as typeof fetch
}

async function rejects(run: () => Promise<unknown>, pattern: RegExp): Promise<boolean> {
  try {
    await run()
    return false
  } catch (error) {
    return pattern.test((error as Error).message)
  }
}

async function networkChecks(): Promise<void> {
  check('api: 403 is a short message', await rejects(() => fetchQuestion('x', fake(403, '<html>cf</html>')), /^LeetCode refused the request \(403\)/))
  check('api: 429 says rate limit', await rejects(() => fetchQuestion('x', fake(429, '')), /rate limiting/))
  check('api: html body is not dumped', await rejects(() => fetchQuestion('x', fake(200, '<html>challenge</html>')), /^LeetCode sent something that is not JSON/))
  check('api: missing question', await rejects(() => fetchQuestion('x', fake(200, { data: { question: null } })), /No LeetCode problem/))
  check(
    'api: id lookup matches exactly',
    (await slugForId('1', fake(200, { data: { list: { total: 2, questions: [
      { questionFrontendId: '10', titleSlug: 'ten', isPaidOnly: false },
      { questionFrontendId: '1', titleSlug: 'two-sum', isPaidOnly: false },
    ] } } }))) === 'two-sum',
  )
  check('api: unknown id', await rejects(() => slugForId('99999', fake(200, { data: { list: { total: 0, questions: [] } } })), /No LeetCode problem 99999/))

  let calls = 0
  const flaky: typeof fetch = (async () => {
    calls += 1
    if (calls === 1) return new Response('busy', { status: 503 })
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":1}' } }] }), { status: 200 })
  }) as typeof fetch
  const config = { apiKey: 'k', baseUrl: 'https://x/api/v1/', models: ['a:free', 'b:free'] }
  const got = await chatJson(config, [], (raw) => JSON.parse(raw) as { ok: number }, Date.now() + 60_000, flaky)
  check('llm: falls through to the next model', got.model === 'b:free' && got.value.ok === 1)
  check(
    'llm: every model failing is one message',
    await rejects(() => chatJson(config, [], () => 1, Date.now() + 60_000, fake(500, 'x')), /No model produced usable tests/),
  )
  check(
    'llm: a bad answer counts as a failure',
    await rejects(
      () => chatJson(config, [], () => { throw new Error('bad shape') }, Date.now() + 60_000, fake(200, { choices: [{ message: { content: 'x' } }] })),
      /bad shape/,
    ),
  )
}

// ---- summary
await networkChecks()
if (failures.length) {
  console.error(`\n${failures.length} leetcode check(s) failed`)
  process.exit(1)
}
console.log('\nall leetcode checks passed')
