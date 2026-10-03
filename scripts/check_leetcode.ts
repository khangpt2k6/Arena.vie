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
import { ndjsonReader, prepareCases, seedDocHex, type CaseProgress } from '../src/lib/room/leetcodeWire.ts'
import {
  orderAnswer,
  refreshHarness,
  rejectCaller,
  retryRequest,
  type ImportedProblem,
} from '../supabase/functions/_shared/leetcode.ts'
import { sliceAt, spinTo } from '../src/lib/wheel.ts'
import { advance, initialPipeline, type PipelineAction } from '../src/components/leetcode/pipeline.ts'
import { buildRunner, caseParams, examplesFor, sameAnswer, withExamples } from '../src/problems/leetcode.ts'
import type { LeetCodeFunctionLevel, LeetCodeSpec } from '../src/problems/types.ts'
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
const unordered = applyHarness(buildHarness(groupSig, 'deep'), 'class Solution:\n    def groups(self, n):\n        return [[2, 1], [0]]')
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
check('model: unordered true reads as outer', gen.unordered === 'outer')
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

// ------------------------------------------------------------ final review fixes

// #1 unordered: outer keeps inner order, deep sorts all the way down, and the
// statement's answer is put in the same order the harness prints.
check('unordered: model spellings', [
  parseGeneration('{"reference":"class Solution: pass","inputs":[[[1],"a"]],"unordered":"deep"}', twoSig).unordered === 'deep',
  parseGeneration('{"reference":"class Solution: pass","inputs":[[[1],"a"]],"unordered":true}', twoSig).unordered === 'outer',
  parseGeneration('{"reference":"class Solution: pass","inputs":[[[1],"a"]],"unordered":"outer"}', twoSig).unordered === 'outer',
  parseGeneration('{"reference":"class Solution: pass","inputs":[[[1],"a"]]}', twoSig).unordered === false,
].every(Boolean))
const outerRun = runPy(applyHarness(buildHarness(groupSig, 'outer'), 'class Solution:\n    def groups(self, n):\n        return [[2, 1], [0]]'), '3')
check('unordered: outer keeps inner order', outerRun.out === '[[0],[2,1]]', outerRun.out + outerRun.err)
const anagramSig = parseSignature('{"name":"groupAnagrams","params":[{"name":"strs","type":"string[]"}],"return":{"type":"list<list<string>>"}}')
const anagramRun = runPy(
  applyHarness(buildHarness(anagramSig, 'deep'), 'class Solution:\n    def groupAnagrams(self, strs):\n        return [["eat","tea","ate"],["bat"],["tan","nat"]]'),
  '["eat","tea","tan","ate","nat","bat"]',
)
check(
  'unordered: statement answer ordered like the harness output',
  orderAnswer('[["bat"],["nat","tan"],["ate","eat","tea"]]', 'deep') === anagramRun.out,
  `${orderAnswer('[["bat"],["nat","tan"],["ate","eat","tea"]]', 'deep')} vs ${anagramRun.out}`,
)
check('unordered: ordered answer untouched when order matters', orderAnswer('[3,1,2]', false) === '[3,1,2]')

// #2 top level prints, a __main__ block and a stray input() cannot reach the judged line.
const noisy = [
  'print("loading")',
  'class Solution:',
  '    def maxEqualRowsAfterFlips(self, matrix):',
  '        return len(matrix)',
  'if __name__ == "__main__":',
  '    print(Solution().maxEqualRowsAfterFlips([[1]]))',
  '    input()',
].join('\n')
const noisyRun = runPy(applyHarness(harness1072, noisy), '[[0,1],[1,1]]')
check('harness: top level prints and __main__ stay out of judged output', noisyRun.out === '2', noisyRun.out + noisyRun.err)

// #3 LeetCode's pow is the builtin, three arguments and all.
const powSig = parseSignature('{"name":"f","params":[{"name":"n","type":"integer"}],"return":{"type":"integer"}}')
const powRun = runPy(applyHarness(buildHarness(powSig, false), 'class Solution:\n    def f(self, n):\n        return pow(2, n, 7) + pow(2, 3)'), '10')
check('harness: builtin pow survives the prelude', powRun.out === '10', powRun.out + powRun.err)

// #4 slugs that start with digits are slugs.
check('query: 3sum is a slug', q('3sum') === '{"kind":"slug","slug":"3sum"}', q('3sum'))
check('query: 01-matrix is a slug', q('01-matrix') === '{"kind":"slug","slug":"01-matrix"}', q('01-matrix'))
check('query: 132-pattern is a slug', q('132-pattern') === '{"kind":"slug","slug":"132-pattern"}', q('132-pattern'))
check('query: 1072. still an id', q('1072.') === '{"kind":"id","id":"1072"}')

// #5 anonymous sessions (every candidate) cannot call the importer.
check('caller: anonymous rejected', rejectCaller({ is_anonymous: true }) !== null)
check('caller: no user rejected', rejectCaller(null) !== null)
check('caller: account allowed', rejectCaller({ is_anonymous: false }) === null)

// #6 regenerate keeps the landed problem; a retry after an error does not burn a model call.
const landed = { slug: 'roman-to-integer' }
check(
  'retry: regenerate on a spin keeps the problem',
  JSON.stringify(retryRequest({ random: true, difficulty: 'EASY' }, landed, true)) === '{"query":"roman-to-integer","refresh":true}',
  JSON.stringify(retryRequest({ random: true, difficulty: 'EASY' }, landed, true)),
)
check('retry: after an error it is a plain retry', JSON.stringify(retryRequest({ query: '1072' }, null, false)) === '{"query":"1072"}')
check('retry: a failed spin spins again', JSON.stringify(retryRequest({ random: true, difficulty: 'HARD' }, null, false)) === '{"random":true,"difficulty":"HARD"}')

// #10 a cached problem gets today's harness, and a legacy boolean flag reads as outer.
const legacy = { ...assembled, unordered: true, harness: 'old' } as unknown as ImportedProblem
const refreshed = refreshHarness(legacy)
check('cache: harness rebuilt on read', refreshed.harness === buildHarness(assembled.signature, 'outer') && refreshed.unordered === 'outer')

// #12 in place problems and #13 interactive problems are rejected up front.
check(
  'question: judged in place is rejected',
  throws(
    () => parseQuestion({ ...fixture, content: '<pre><strong>Output:</strong> 2, nums = [1,2,_]</pre>', exampleTestcases: '[1,1,2]' }),
    /in place/,
  ),
)
check(
  'question: interactive api is rejected',
  throws(
    () => parseQuestion({ ...fixture, codeSnippets: [{ langSlug: 'python3', code: '# The isBadVersion API is already defined for you.\nclass Solution:\n    pass' }] }),
    /interactive/i,
  ),
)

// #1, #8, #15 through the pure case preparer.
const importedAnagrams = {
  ...assembled,
  signature: anagramSig,
  unordered: 'deep',
  examples: [{ input: '["eat","tea","tan","ate","nat","bat"]', expected: '[["bat"],["nat","tan"],["ate","eat","tea"]]' }],
  generated: ['["a"]', '["slow"]', '["b"]'],
} as ImportedProblem
const outputs2: Record<string, { ok: boolean; output: string; timeMs: number }> = {
  '["eat","tea","tan","ate","nat","bat"]': { ok: true, output: anagramRun.out, timeMs: 20 },
  '["a"]': { ok: true, output: '[["a"]]', timeMs: 10 },
  '["slow"]': { ok: true, output: '[["slow"]]', timeMs: 5000 },
  '["b"]': { ok: true, output: '[["b"]]', timeMs: 10 },
}
const rowsSeen: CaseProgress[] = []
const prepared = await prepareCases(importedAnagrams, async (input) => outputs2[input], (row) => rowsSeen.push(row))
check('cases: unordered example verifies against the reference', prepared.verified, JSON.stringify(rowsSeen))
check('cases: example expected stored in harness order', prepared.cases[0].expected === anagramRun.out, prepared.cases[0]?.expected)
check('cases: a case the reference barely finishes is dropped', prepared.cases.length === 3 && !prepared.cases.some((c) => c.input === '["slow"]'), JSON.stringify(prepared.cases.map((c) => c.input)))
const stopper = new AbortController()
let runs = 0
await prepareCases(importedAnagrams, async (input) => {
  runs += 1
  stopper.abort()
  return outputs2[input]
}, () => {}, stopper.signal).catch(() => {})
check('cases: closing the modal stops the runs', runs === 1, String(runs))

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
  // #14 room for reasoning models, and a progress note per model tried.
  const bodies: Record<string, unknown>[] = []
  const tried: string[] = []
  const recorder: typeof fetch = (async (_url: string, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
    return new Response(bodies.length === 1 ? 'busy' : JSON.stringify({ choices: [{ message: { content: 'x' } }] }), { status: bodies.length === 1 ? 503 : 200 })
  }) as typeof fetch
  await chatJson(config, [], (raw) => raw, Date.now() + 60_000, recorder, (model) => tried.push(model))
  check('llm: asks for enough output tokens', Number(bodies[0].max_tokens) >= 16000, String(bodies[0].max_tokens))
  check('llm: keeps reasoning short', JSON.stringify(bodies[0].reasoning) === '{"effort":"low"}', JSON.stringify(bodies[0].reasoning))
  check('llm: reports each model it tries', tried.join(',') === 'a:free,b:free', tried.join(','))
  check('prompt: small inputs', generationMessages(parsed)[1].content.includes('under 300 characters'))
  check('prompt: explains outer and deep', /"outer"/.test(generationMessages(parsed)[1].content) && /"deep"/.test(generationMessages(parsed)[1].content))

  check(
    'llm: a bad answer counts as a failure',
    await rejects(
      () => chatJson(config, [], () => { throw new Error('bad shape') }, Date.now() + 60_000, fake(200, { choices: [{ message: { content: 'x' } }] })),
      /bad shape/,
    ),
  )
}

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
}

// ---- summary
await networkChecks()
if (failures.length) {
  console.error(`\n${failures.length} leetcode check(s) failed`)
  process.exit(1)
}
console.log('\nall leetcode checks passed')
