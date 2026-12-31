/**
 * Holds the room's case import and statement markdown to fixed behaviour.
 *
 * `src/lib/room/importCases.ts` reads whatever an interviewer pastes into the
 * Import box. Every shape it promises to read is pinned here, along with the
 * lines it must not mistake for a label. `renderStatement` is checked for the
 * two things a pasted statement relies on: section titles become headings,
 * and nothing typed can put HTML or a script link in the candidate's page.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_import_cases.ts
 */
import { MAX_IMPORT, pairFiles, parseCases } from '../src/lib/room/importCases'
import { renderStatement } from '../src/components/room/markdown'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(detail ? `${name}: ${detail}` : name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

const pairs = (source: string) =>
  parseCases(source).cases.map((entry) => [entry.input, entry.expected])

const same = (actual: unknown, expected: unknown) => JSON.stringify(actual) === JSON.stringify(expected)

// ------------------------------------------------------------------- JSON

{
  const result = parseCases('[{"input": "1 2", "expected": "3"}, {"stdin": "4 5", "stdout": "9", "hidden": true, "name": "big"}]')
  check('json: objects with either key family', same(pairs('[{"input": "1 2", "expected": "3"}, {"stdin": "4 5", "stdout": "9"}]'), [['1 2', '3'], ['4 5', '9']]))
  check('json: hidden and name are kept', result.cases[1].hidden && result.cases[1].name === 'big')
  check('json: format is json', result.format === 'json')
}
check('json: pairs', same(pairs('[["1 2", "3"], ["", "0"]]'), [['1 2', '3'], ['', '0']]))
check('json: a cases wrapper', same(pairs('{"cases": [{"input": "a", "output": "b"}]}'), [['a', 'b']]))
check('json: non string values are stringified', same(pairs('[{"input": [1, 2], "output": 3}]'), [['[1,2]', '3']]))
check('json: an object that is not a list is an error', parseCases('{"input": "1"}').error !== null)

// ----------------------------------------------------------------- blocks

check(
  'blocks: Input and Output labels, multi line',
  same(pairs('Input:\n2\n1 2\nOutput:\n3\n\nInput:\n0\nOutput:\n0\n'), [['2\n1 2', '3'], ['0', '0']]),
)
check(
  'blocks: a value on the label line',
  same(pairs('Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]'), [['nums = [2,7,11,15], target = 9', '[0,1]']]),
)
check(
  'blocks: LeetCode examples with bold labels and an explanation',
  same(
    pairs('Example 1:\n**Input:** 1 2\n**Output:** 3\nExplanation: 1 + 2 is 3.\n\nExample 2:\n**Input:** 5 5\n**Output:** 10'),
    [['1 2', '3'], ['5 5', '10']],
  ),
)
check('blocks: example headers name the case', parseCases('Example 2:\nInput: 1\nOutput: 1').cases[0].name === 'Example 2')
check(
  'blocks: HackerRank sample labels',
  same(pairs('Sample Input 0\n\n3\n1 2 3\n\nSample Output 0\n\n6\n'), [['3\n1 2 3', '6']]),
)
check('blocks: markdown headings and stdin/stdout', same(pairs('### stdin\nabc\n### stdout\ncba'), [['abc', 'cba']]))
check('blocks: hidden in the label', parseCases('Input (hidden):\n1\nOutput:\n1').cases[0].hidden)
check('blocks: a named label', parseCases('Input (empty list):\n0\nOutput:\n[]').cases[0].name === 'empty list')
check('blocks: blank lines inside a block survive', same(pairs('Input:\na\n\nb\nOutput:\nab'), [['a\n\nb', 'ab']]))
check('blocks: output without input is a case with no stdin', same(pairs('Output:\nhello'), [['', 'hello']]))
check('blocks: a missing output is counted', parseCases('Input:\n1\nInput:\n2\nOutput:\n2').missingExpected === 1)
check(
  'blocks: a line that is just "test" stays input',
  same(pairs('Input:\ntest\nOutput:\nTEST'), [['test', 'TEST']]),
)
check('blocks: plain text with no labels is an error', parseCases('1 2\n3').error !== null)
check('empty paste is neither cases nor an error', (() => {
  const result = parseCases('   \n ')
  return result.cases.length === 0 && result.error === null
})())
check(
  `more than ${MAX_IMPORT} is refused`,
  parseCases(JSON.stringify(Array.from({ length: MAX_IMPORT + 1 }, () => ['1', '1']))).error !== null,
)

// ------------------------------------------------------------------ files

{
  const result = pairFiles([
    { name: 'input/input01.txt', text: 'b\r\n' },
    { name: 'output/output01.txt', text: 'B\n' },
    { name: 'input/input00.txt', text: 'a\n' },
    { name: 'output/output00.txt', text: 'A\n' },
  ])
  check('files: paired by number, in order', same(result?.cases.map((entry) => [entry.input, entry.expected]), [['a', 'A'], ['b', 'B']]))
}
check('files: in/out and .in/.out names', pairFiles([{ name: '1.in', text: 'x' }, { name: '1.out', text: 'y' }])?.cases.length === 1)
check('files: one plain file is not a pair', pairFiles([{ name: 'cases.json', text: '[]' }]) === null)

// ---------------------------------------------------------------- markdown

{
  const html = renderStatement('Problem Description\nA billing system.\nInput Format\nFour integers:\n\nstart1 end1')
  check('markdown: a bare section line becomes a heading', html.includes('<h4>Problem Description</h4>') && html.includes('<h4>Input Format</h4>'), html)
  check('markdown: a line break stays a line break', html.includes('Four integers:') && !html.includes('Input Format A'), html)
}
check('markdown: tables render', renderStatement('| a | b |\n| - | - |\n| 1 | 2 |').includes('<table>'))
check('markdown: raw html is shown as text', !renderStatement('<script>alert(1)</script>').includes('<script>'))
check('markdown: so is half a tag after a <code>', !renderStatement('<code><img/src=x>').includes('<img'))
check('markdown: a javascript link is not a link', !renderStatement('[x](javascript:alert(1))').includes('href'))
check('markdown: an http link opens elsewhere', renderStatement('[x](https://example.com)').includes('target="_blank"'))
check('markdown: an image loads nothing', !renderStatement('![alt](https://example.com/a.png)').includes('<img'))
check('markdown: a fenced section title stays code', !renderStatement('```\nConstraints\n```').includes('<h4>'))

// ------------------------------------------------------------

console.log('')
if (failures.length) {
  console.error(`${failures.length} import assertion(s) failed.`)
  process.exit(1)
}
console.log('Case import and statement markdown read what they promise.')
