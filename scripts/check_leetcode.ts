/**
 * Holds the LeetCode import's pure logic to fixed behaviour.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_leetcode.ts
 */
import { readFileSync } from 'node:fs'
import {
  canonicalJson,
  exampleOutputs,
  htmlToMarkdown,
  isSupportedType,
  parseQuery,
  parseQuestion,
  parseSignature,
  splitExamples,
  type RawQuestion,
} from '../supabase/functions/_shared/leetcode.ts'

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

// ---- summary
if (failures.length) {
  console.error(`\n${failures.length} leetcode check(s) failed`)
  process.exit(1)
}
console.log('\nall leetcode checks passed')
