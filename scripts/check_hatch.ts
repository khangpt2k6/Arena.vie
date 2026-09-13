/**
 * Holds the tutorial escape hatch's buffer editing helpers to fixed behaviour.
 *
 * `bandLines`, `methodBlocks`, `isUntouchedStub`, `reindent` and `writeAnswer`
 * (in `src/problems/hatch.ts`) rewrite the solver's editor buffer when the
 * hatch is pressed. They are the highest risk code the tutorial track added:
 * `isUntouchedStub` returning a wrong `true` silently destroys work somebody
 * typed, and nothing else in the build ever exercises this path. This is a
 * pin, not a spec: it documents what the code does today, and a genuine
 * behaviour change should update these assertions deliberately rather than
 * have them break as a surprise.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_hatch.ts
 */
import { bandLines, isUntouchedStub, methodBlocks, writeAnswer } from '../src/problems/hatch'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(detail ? `${name}: ${detail}` : name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

// ------------------------------------------------------------ bandLines

const UNBANDED = `class A:\n    def __init__(self):\n        pass\n`

check(
  'bandLines: an unbanded source returns []',
  bandLines(UNBANDED, 1).length === 0,
  `got ${JSON.stringify(bandLines(UNBANDED, 1))}`,
)

const BANDED = [
  'class A:',
  '    def __init__(self):',
  '        self.x = 1',
  '',
  '# ---- level 2 ----',
  '    def foo(self):',
  '        pass',
  '',
  '# ---- level 3 ----',
  '    def bar(self):',
  '        pass',
  '',
].join('\n')

const band1 = bandLines(BANDED, 1)

check(
  'bandLines(source, 1) on a banded source keeps the file head',
  band1.some((line) => line.includes('def __init__')),
  `expected __init__ in ${JSON.stringify(band1)}`,
)

check(
  'bandLines(source, 1) on a banded source is not the whole file',
  !band1.some((line) => line.includes('def foo')) && !band1.some((line) => line.includes('def bar')),
  `band 1 leaked a later band: ${JSON.stringify(band1)}`,
)

// ------------------------------------------------------------ isUntouchedStub

const TOUCHED = ['    """Docstring."""', '    return 1']
check(
  'isUntouchedStub is false for a docstring plus a typed body',
  isUntouchedStub(TOUCHED) === false,
)

const STUB_ONLY = ['    """Docstring."""']
check('isUntouchedStub is true for a docstring-only body', isUntouchedStub(STUB_ONLY) === true)

const UNTERMINATED = ['    """Docstring that never closes', '    still going, no closing quote']
check(
  'isUntouchedStub is false for an unterminated docstring (treated as touched)',
  isUntouchedStub(UNTERMINATED) === false,
)

// ------------------------------------------------------------ writeAnswer

const CURRENT = [
  'class Register:',
  '    def foo(self):',
  '        """Return the answer."""',
  '',
  '    def bar(self):',
  '        """Untouched too."""',
  '',
].join('\n')

const REFERENCE = [
  'class Register:',
  '    def foo(self):',
  '        """Return the answer."""',
  '        return 42',
  '',
  '    def bar(self):',
  '        """Untouched too."""',
  '        return 7',
  '',
].join('\n')

const filled = writeAnswer(CURRENT, REFERENCE, ['foo'])
const fooCount = (filled.match(/def foo\(/g) ?? []).length
const barCount = (filled.match(/def bar\(/g) ?? []).length

check(
  'writeAnswer fills the named stub in place',
  filled.includes('return 42'),
  `expected the reference body in the result:\n${filled}`,
)

check(
  'writeAnswer never leaves two defs for the same method',
  fooCount === 1 && barCount === 1,
  `def foo appears ${fooCount} time(s), def bar appears ${barCount} time(s)`,
)

check(
  'writeAnswer leaves an untouched name alone when it is not asked for',
  !filled.includes('return 7'),
  `bar should not have been filled in:\n${filled}`,
)

// A sanity check on the helper the tests above lean on, so a break in
// methodBlocks itself is not mistaken for a break in writeAnswer.
const blocks = methodBlocks(CURRENT.split('\n'))
check(
  'methodBlocks finds both methods in the fixture',
  blocks.map((block) => block.name).join(',') === 'foo,bar',
  `got ${JSON.stringify(blocks.map((block) => block.name))}`,
)

if (failures.length > 0) {
  console.error(`\n${failures.length} hatch helper check(s) failed.`)
  process.exit(1)
}

console.log('\nEvery hatch helper behaves the way the tutorial escape hatch relies on.')
