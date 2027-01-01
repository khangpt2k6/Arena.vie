/**
 * Models on the solver's own computer, without a model: how an edit lands in a
 * file, what the grammar lets through, whole agent turns played from a script
 * on the real Python runtime, how a question is cut to fit, and how Ollama,
 * LM Studio and llama.cpp are found and asked, with stand-ins for all three.
 *
 *   npm run check-local
 */
import type { AssistMessage, AssistRequest } from '../src/lib/ai/assistant'
import { askLocal, generateWith } from '../src/lib/ai/local'
import { ANSWER_TOKENS, fitted } from '../src/lib/ai/local/fit'
import { inCircles } from '../src/lib/ai/local/circles'
import { askProgram } from '../src/lib/ai/local/programs'
import { isHere } from '../src/lib/ai/local/reach'
import { APPS, appAt, fixFor, learn, lookAround, modelsOf, plainName } from '../src/lib/ai/local/servers'
import type { App } from '../src/lib/ai/local/servers'
import { inTurn } from '../src/lib/ai/local/tab'
import { TAB_MODELS } from '../src/lib/ai/local/tabModels'
import { LocalError } from '../src/lib/ai/local/types'
import type { LocalMessage, LocalModel } from '../src/lib/ai/local/types'
import { agentLoop, toolArgs } from '../src/lib/ai/loop'
import type { AgentHost, Answered, ProposedWrite } from '../src/lib/ai/loop'
import { SMALL_STEPS, smallThink } from '../src/lib/ai/small/agent'
import type { Generate, Trial } from '../src/lib/ai/small/agent'
import { callsIn, filesFor, gapsIn, homesOf, outline, tokensIn } from '../src/lib/ai/small/context'
import { grammarFor, parseAction } from '../src/lib/ai/small/grammar'
import { namesIn, partsIn, placeIn, placesIn, sourceOf, splice } from '../src/lib/ai/small/splice'
import { effectOf, outcomeOf } from '../src/lib/ai/small/trial'
import { loadRook } from '../src/lib/rook'
import { applyEdits } from '../src/lib/rook/edits'
import { PROBLEMS } from './check_rook_rounds'
import { Engine } from './engine'

let checks = 0
let failed = 0
function check(what: string, ok: boolean, detail?: unknown): void {
  checks += 1
  if (ok) return
  failed += 1
  console.error(`FAIL ${what}${detail === undefined ? '' : `\n     ${(typeof detail === 'string' ? detail : JSON.stringify(detail))?.slice(0, 900)}`}`)
}
const same = (what: string, got: unknown, want: unknown) => check(what, JSON.stringify(got) === JSON.stringify(want), { got, want })

/** The why of an edit that cannot be made, or the text of one that can. */
const landed = (result: ReturnType<typeof splice>) => ('text' in result ? result.text : `WHY ${result.why}`)

// ---------------------------------------------------- an edit lands in a file

const DESK = `"""The desk."""
from dataclasses import dataclass

from library.errors import LibraryError
from library.loans import add_loan

LIMIT = 3


@dataclass(frozen=True)
class Loan:
    book: str
    due: int = 0


def is_late(loan: Loan, today: int) -> bool:
    return today >= loan.due


class Desk:
    """Lends books."""

    def __init__(self, limit: int = LIMIT) -> None:
        self.limit = limit
        self.closed = False

    @property
    def is_open(self) -> bool:
        return not self.closed

    def lend(self, book: str) -> Loan:
        # one comment
        return add_loan(book)

    def shut(self) -> None:
        self.closed = True
`

{
  const late = landed(splice('library/desk.py', DESK, 'def is_late(loan: Loan, today: int) -> bool:\n    return today > loan.due\n', 'is_late'))
  check('a function is swapped and nothing else moves', late === DESK.replace('today >= loan.due', 'today > loan.due'), late)
  const method = landed(splice('library/desk.py', DESK, 'def lend(self, book: str) -> Loan:\n    if self.closed:\n        raise LibraryError("closed")\n    return add_loan(book)', 'Desk.lend'))
  check('a method is swapped inside its class', method.includes('        if self.closed:\n            raise LibraryError("closed")\n        return add_loan(book)\n\n    def shut'), method)
  same('a method keeps its class when only its name is given', landed(splice('library/desk.py', DESK, 'def lend(self, book: str) -> Loan:\n    return add_loan(book)', 'lend')).match(/def lend/g)?.length, 1)
  check('a decorator that was forgotten stays', landed(splice('library/desk.py', DESK, 'def is_open(self) -> bool:\n    return self.closed is False', 'Desk.is_open')).includes('    @property\n    def is_open(self) -> bool:\n        return self.closed is False'))
  check('indented code is taken as well', landed(splice('library/desk.py', DESK, '    def shut(self) -> None:\n        self.closed = 1\n', 'Desk.shut')).includes('    def shut(self) -> None:\n        self.closed = 1'))
  check('a new method lands in the class', landed(splice('library/desk.py', DESK, 'def reopen(self) -> None:\n    self.closed = False', 'Desk.reopen')).includes('    def reopen(self) -> None:\n        self.closed = False'))
  check('a new function lands at the margin', /^def is_early/m.test(landed(splice('library/desk.py', DESK, 'def is_early(loan: Loan) -> bool:\n    return False', 'is_early'))))
  const wholeClass = landed(splice('library/desk.py', DESK, 'class Desk:\n    def shut(self) -> None:\n        self.closed = None\n', 'Desk'))
  check('a class written in part keeps the rest', wholeClass.includes('self.closed = None') && wholeClass.includes('def lend') && wholeClass.includes('"""Lends books."""'), wholeClass)
  const field = landed(splice('library/desk.py', DESK, '@dataclass(frozen=True)\nclass Loan:\n    book: str\n    due: int = 0\n    fee: int = 0\n', 'Loan'))
  check('a new field of a dataclass lands under the others', field.includes('    due: int = 0\n    fee: int = 0\n'), field)
  check('a constant changes in place', landed(splice('library/desk.py', DESK, 'LIMIT = 5', '')).includes('\nLIMIT = 5\n'))
  check('a loose line is turned down', landed(splice('library/desk.py', DESK, 'total = 3', 'Desk.lend')).startsWith('WHY That is a line'))
  check('code with a hole in it is turned down', landed(splice('library/desk.py', DESK, 'def lend(self, book):\n    # ... existing code ...\n    return 1', 'Desk.lend')).startsWith('WHY Part of the code'))
  check('prose is turned down', landed(splice('library/desk.py', DESK, 'print("hi")', 'Desk.lend')).startsWith('WHY There is no function'))
  check('a class method in a file with no classes is a function', /^def make\(cls\)/m.test(landed(splice('a.py', 'KINDS = {}\n\n\ndef old():\n    return 1\n', 'def make(cls):\n    return cls', 'All'))))
  const two = 'class A:\n    def go(self):\n        return 1\n\n\nclass B:\n    def go(self):\n        return 2\n'
  check('a method two classes have needs the class', landed(splice('a.py', two, 'def go(self):\n    return 3', 'go')).startsWith('WHY Say which class'))
  check('a new file is written whole', landed(splice('library/new.py', undefined, 'def one() -> int:\n    return 1', 'one')) === 'def one() -> int:\n    return 1\n')

  same('the places of a file', placesIn(DESK), ['Loan', 'is_late', 'Desk', 'Desk.__init__', 'Desk.is_open', 'Desk.lend', 'Desk.shut'])
  check('a long class is offered one method at a time', !placesIn(DESK.replace('# one comment', `# one${'\n        # more'.repeat(30)}`)).includes('Desk'))
  same('a bare method name finds its class', [placeIn(DESK, 'lend'), placeIn(DESK, 'Desk'), placeIn(DESK, 'nope'), placeIn(two, 'go')], ['Desk.lend', 'Desk', 'nope', 'go'])

  const homes = new Map([['round_half_up', 'library/money.py'], ['is_late', 'library/desk.py']])
  const wants = landed(splice('library/desk.py', DESK, 'def lend(self, book: str) -> Loan:\n    fee = round_half_up(Decimal("1.5"))\n    late = is_late(Loan(book), 1)\n    self.json.dumps(fee)\n    return json.loads(book)', 'Desk.lend', homes))
  check('names come with their import', wants.includes('from library.money import round_half_up') && wants.includes('from decimal import Decimal') && /^import json$/m.test(wants), wants)
  check('a name of the file itself does not', !wants.includes('import is_late') && wants.match(/^from dataclasses/gm)?.length === 1)
  const inside = landed(splice('library/desk.py', DESK, 'def lend(self, book: str) -> Loan:\n    self.log(f"{book}: {round_half_up(1)} {{math}} json.loads", map(Decimal, [book]))\n    return add_loan(book)', 'Desk.lend', homes))
  check('a helper in an f-string or passed on by name comes with its import too', inside.includes('import round_half_up') && inside.includes('import Decimal') && !/^import/m.test(inside), inside)
  const binds = landed(splice('library/desk.py', DESK, 'def lend(self, date: str, field=None) -> Loan:\n    for replace in date:\n        pass\n    return self.deque(field)', 'Desk.lend', homes))
  check('a parameter, a loop variable and an attribute do not', !/import (date|field|replace|deque)|from (datetime|collections)/.test(binds.replace(/^from dataclasses import dataclass$/m, '')), binds)
}

/** Every file of the rounds, as given and as solved: writing a function over itself changes nothing. */
const rounds = await Promise.all(Object.entries(PROBLEMS).map(async ([slug, load]) => ({ slug, problem: await load(), script: await loadRook(slug) })))
{
  let functions = 0
  for (const { slug, problem } of rounds) {
    const { files, solution } = problem.workspace as unknown as { files: Record<string, string>; solution: Record<string, string> }
    for (const [path, text] of [...Object.entries(files), ...Object.entries(solution ?? {})]) {
      if (!path.endsWith('.py')) continue
      const source = text.replace(/\r/g, '')
      for (const place of placesIn(source)) {
        functions += 1
        const code = sourceOf(source, place)
        const back = splice(path, source, code, place)
        check(`${slug} ${path} ${place} written over itself`, 'text' in back && back.text === source, 'text' in back ? back.text.slice(0, 400) : back.why)
      }
      const map = outline(path, source)
      const missing = path.startsWith('tests/') ? [] : [...source.matchAll(/^(?:async )?def (\w+)\(/gm)].map((match) => match[1]).filter((name) => !map.includes(` ${name}(`))
      same(`${slug} ${path} is on the map with every function`, missing, [])
      check(`${slug} ${path} in parts`, partsIn(source).map((part) => part.text.replace(/\s+/g, '')).join('') === source.replace(/\s+/g, ''), path)
    }
  }
  check('that was a lot of functions', functions > 300, functions)
}

{
  const FARES = 'class Fares:\n    rate = 2\n\n    @staticmethod\n    def cents(card: int, metres: int) -> int:\n        return card * metres\n\n    def total(self, metres: int) -> int:\n        return self.cents(3, metres)\n\n    def reset(self) -> None:\n        self.rate = 2\n'
  const put = (place: string, code: string) => landed(splice('fares.py', FARES, code, place))
  const cents = put('Fares.cents', 'def cents(self, card: int, metres: int) -> int:\n    return round(card * metres)')
  check('a static method stays one when the answer gives it a self', cents.includes('    @staticmethod\n    def cents(card: int, metres: int) -> int:\n        return round(card * metres)\n'), cents)
  const lines = put('Fares.cents', 'def cents(\n    self,\n    card: int,\n    metres: int,\n) -> int:\n    return card')
  check('also when its head takes several lines', lines.includes('    @staticmethod\n    def cents(\n        card: int,\n'), lines)
  const freed = put('Fares.cents', 'def cents(self, card: int, metres: int) -> int:\n    return self.rate * card * metres')
  check('one that uses the object is static no more', !freed.includes('@staticmethod') && freed.includes('    def cents(self, card: int'), freed)
  const total = put('Fares.total', 'def total(metres: int) -> int:\n    return self.cents(4, metres)')
  check('a method that lost its self gets it back', total.includes('    def total(self, metres: int) -> int:\n        return self.cents(4, metres)\n'), total)
  const reset = put('Fares.reset', 'def reset() -> None:\n    self.rate = 3')
  check('with nothing after it there is no comma', reset.includes('    def reset(self) -> None:\n'), reset)
}

// --------------------------------------------------------------- the grammar

type Node = { lit: string } | { set: RegExp } | { ref: string } | { any: Node[] } | { all: Node[] } | { of: Node; min: number; max: number }

/** Enough of the grammar language of llama.cpp and XGrammar to ask it a question: could this text have been written? */
function writes(grammar: string, text: string): boolean {
  const rules = new Map<string, Node>()
  for (const line of grammar.split('\n')) {
    const [, name, body] = /^([\w-]+) ::= (.*)$/.exec(line) ?? []
    if (!name) throw new Error(`Not a rule: ${line}`)
    let at = 0
    const skip = () => {
      while (body[at] === ' ') at += 1
    }
    const either = (): Node => {
      const options = [row()]
      while ((skip(), body[at] === '|')) {
        at += 1
        options.push(row())
      }
      return options.length > 1 ? { any: options } : options[0]
    }
    const row = (): Node => {
      const parts: Node[] = []
      for (;;) {
        skip()
        let node: Node
        const rest = body.slice(at)
        const [literal] = /^"(?:\\.|[^"\\])*"/.exec(rest) ?? []
        const [set] = /^\[(?:\\.|[^\]\\])*\]/.exec(rest) ?? []
        const [ref] = /^[\w-]+/.exec(rest) ?? []
        if (literal) node = { lit: JSON.parse(literal) as string }
        else if (set) node = { set: new RegExp(`^${set}$`) }
        else if (rest[0] === '(') {
          at += 1
          node = either()
          skip()
          if (body[at] !== ')') throw new Error(`No end to a group in ${line}`)
          at += 1
        } else if (ref) node = { ref }
        else break
        at += literal?.length ?? set?.length ?? (rest[0] === '(' ? 0 : ref.length)
        const [times, few, most] = /^(?:[*+?]|\{(\d+),(\d+)\})/.exec(body.slice(at)) ?? []
        if (times) {
          at += times.length
          node = { of: node, min: few ? Number(few) : times === '+' ? 1 : 0, max: most ? Number(most) : times === '?' ? 1 : Infinity }
        }
        parts.push(node)
      }
      return { all: parts }
    }
    rules.set(name, either())
    if (at < body.length) throw new Error(`Left over in ${name}: ${body.slice(at)}`)
  }
  const ends = (node: Node, from: Set<number>): Set<number> => {
    if ('lit' in node) return new Set([...from].filter((at) => text.startsWith(node.lit, at)).map((at) => at + node.lit.length))
    if ('set' in node) return new Set([...from].filter((at) => at < text.length && node.set.test(text[at])).map((at) => at + 1))
    if ('ref' in node) {
      const rule = rules.get(node.ref)
      if (!rule) throw new Error(`There is no rule ${node.ref}`)
      return ends(rule, from)
    }
    if ('any' in node) return new Set(node.any.flatMap((option) => [...ends(option, from)]))
    if ('all' in node) return node.all.reduce((now, part) => ends(part, now), from)
    let now = from
    const reached = new Set(node.min === 0 ? from : [])
    for (let count = 1; count <= node.max && now.size; count += 1) {
      now = new Set([...ends(node.of, now)].filter((at) => !reached.has(at)))
      if (count >= node.min) now.forEach((at) => reached.add(at))
    }
    return reached
  }
  return ends(rules.get('root')!, new Set([0])).has(text.length)
}

{
  const grammar = grammarFor({ read: ['library/loans.py'], edit: [{ path: 'library/desk.py', places: ['is_late', 'Shelf', 'Desk.lend'] }, { path: 'library/fees.py', places: [] }] })
  const LEND = 'def lend(self, book: str) -> Loan:\n    return add_loan(book)\n'
  const edit = (target: string, code = LEND) => `NOTE The loan is made twice here.\nEDIT ${target}\n\`\`\`python\n${code}\`\`\``
  const yes: [string, string][] = [
    ['an edit of a method', edit('library/desk.py Desk.lend')],
    ['a class written whole', edit('library/desk.py Shelf', 'class Shelf:\n    size = 3\n')],
    ['an edit with a decorator', edit('library/desk.py is_late', '@cache\ndef is_late(loan) -> bool:\n    return True\n')],
    ['a head over several lines', edit('library/desk.py is_late', 'def is_late(\n    loan: Loan,\n) -> bool:\n\n    return True\n')],
    ['a class', edit('library/desk.py new Shelf', 'class Shelf:\n    size = 3\n')],
    ['a new method', edit('library/desk.py new Desk.reopen')],
    ['a file that is not there yet', edit('library/fees.py new fee')],
    ['a file it may ask for', 'NOTE The limit lives there.\nREAD library/loans.py'],
    ['the end', 'NOTE Every step of the README is in place.\nDONE'],
  ]
  const no: [string, string][] = [
    ['an edit of a function that was ruled out', edit('library/desk.py Desk.shut')],
    ['the bare name of a method', edit('library/desk.py lend')],
    ['a file it was not shown', edit('library/loans.py is_late')],
    ['a file that does not exist', 'NOTE The limit lives there.\nREAD library/nope.py'],
    ['prose', 'Sure! Here is the fix.'],
    ['two functions in one edit', edit('library/desk.py is_late', 'def a():\n    return 1\ndef b():\n    return 2\n')],
    ['code that is no function', edit('library/desk.py is_late', 'return 1\n')],
    ['another function than the one it named', edit('library/desk.py is_late', LEND)],
    ['a class under the name of a method', edit('library/desk.py Desk.lend', 'class Desk:\n    size = 3\n')],
    ['text after the end', 'NOTE Every step of the README is in place.\nDONE and dusted'],
  ]
  check('a note of a few sentences fits', writes(grammar, `NOTE ${'The rate of 1.15 in money.py is cut. '.repeat(3)}\nDONE`))
  check('one that never ends does not', !writes(grammar, `NOTE ${'Let me look again. '.repeat(14)}\nDONE`))
  const held = grammarFor({
    read: [],
    edit: [{ path: 'library/desk.py', places: ['Desk.lend', 'is_late'] }],
    gaps: [{ path: 'library/desk.py', place: 'Desk.reopen', kind: 'def', says: '' }, { path: 'library/errors.py', place: 'BranchOpen', kind: 'class', says: '' }, { path: 'library/models.py', place: 'OPEN', kind: 'set', says: '' }],
  })
  check('nothing in a grammar is counted, that costs the engine in the tab seconds a word', ![grammar, held].some((text) => /\{\d/.test(text)))
  for (const [what, text] of yes) check(`the grammar takes ${what}`, writes(grammar, text), text)
  for (const [what, text] of no) check(`the grammar refuses ${what}`, !writes(grammar, text), text)
  const reopen = LEND.replace('lend', 'reopen')
  const todo: [string, string][] = [
    ['a method from the list', edit('library/desk.py Desk.reopen', reopen)],
    ['the same with the word new in front', edit('library/desk.py new Desk.reopen', reopen)],
    ['a class from the list', edit('library/errors.py BranchOpen', 'class BranchOpen(LibraryError):\n    pass\n')],
    ['a constant from the list', edit('library/models.py OPEN', 'OPEN = "open"\n\n')],
    ['the end before the list is done', 'NOTE The rest is beyond me.\nDONE'],
  ]
  for (const [what, text] of todo) check(`with a list to write the grammar takes ${what}`, writes(held, text) && parseAction(text) !== null, text)
  check('with a list to write nothing else is touched', ![edit('library/desk.py Desk.lend'), edit('library/desk.py is_late', 'def is_late():\n    return 1\n'), edit('library/desk.py new Desk.other', LEND.replace('lend', 'other'))].some((text) => writes(held, text)))
  check('with nothing to read there is no READ', !writes(grammarFor({ read: [], edit: [] }), 'NOTE The limit lives there.\nREAD a.py'))

  for (const [what, text] of yes) check(`the parser reads ${what}`, parseAction(text) !== null)
  same('new is a word and not a name', parseAction(edit('library/desk.py new Shelf'))?.action, { kind: 'edit', path: 'library/desk.py', place: 'Shelf', code: 'def lend(self, book: str) -> Loan:\n    return add_loan(book)' })
  same('a loose answer is read too', parseAction('Sure.\n\n**EDIT:** `library/desk.py` `Desk.lend`\n\nHere:\n```py\ndef lend(self):\n    return 1\n```\nDone!')?.action, { kind: 'edit', path: 'library/desk.py', place: 'Desk.lend', code: 'def lend(self):\n    return 1' })
  same('thinking is not part of it', parseAction('<think>EDIT a.py x</think>\nNOTE The end.\nDONE'), { note: 'The end.', action: { kind: 'done' } })
  same('an answer that was cut off loses its last statement', (parseAction('NOTE x\nEDIT a.py one\n```python\ndef one():\n    return 1\ndef two(\n    a,')?.action as { code: string }).code.trim(), 'def one():\n    return 1')
  check('an empty block is no action', parseAction('EDIT a.py one\n```python\n```') === null)
  check('prose is no action', parseAction('I would change the rounding.') === null)
}

// ------------------------------------------------------- what a test run says

{
  const run = (code: number, output: string) => outcomeOf(`exit code ${code}\n${output}`)
  const red = run(1, 'E       assert 114 == 115\nFAILED tests/test_a.py::test_one - assert\nFAILED tests/test_a.py::test_two - assert\n2 failed, 3 passed, 8 deselected in 0.05s')
  const half = run(1, 'E       assert 9 == 10\nFAILED tests/test_a.py::test_two - assert\n1 failed, 4 passed, 8 deselected in 0.05s')
  const other = run(1, 'E       assert 7 == 115\nFAILED tests/test_a.py::test_one - assert\nFAILED tests/test_a.py::test_two - assert\n2 failed, 3 passed in 0.05s')
  const broke = run(1, 'E       assert 1\nFAILED tests/test_a.py::test_three - assert\n1 failed, 4 passed in 0.05s')
  const dead = run(2, "E   ImportError: cannot import name 'x'\nERROR tests/test_a.py\n1 error in 0.10s")
  same('the short line leaves out what was not run', red.summary, '2 failed, 3 passed')
  same('what an edit did', [effectOf(red, run(0, '5 passed in 0.1s')), effectOf(red, half), effectOf(red, other), effectOf(red, red), effectOf(red, broke), effectOf(red, dead)], ['passes', 'better', 'other', 'same', 'worse', 'worse'])
  const unloaded = (...files: string[]) => run(1, `${files.map((file) => `_______ ERROR collecting tests/${file} ________\nlibrary/rules.py:6: in <module>\n    from library.desk import Desk\nE   ImportError: cannot import name 'Desk'`).join('\n')}\n===== ${files.length} errors in 0.19s =====`)
  same('a test file that does not load any more is no progress, and one that loads again is', [effectOf(red, unloaded('test_a.py')), effectOf(unloaded('test_a.py', 'test_b.py'), unloaded('test_b.py')), effectOf(unloaded('test_a.py'), red), effectOf(unloaded('test_a.py'), broke)], ['worse', 'better', 'better', 'better'])
  const missing = run(1, "tests/test_a.py:3: in test_one\n    desk.reopen()\nE   AttributeError: 'Desk' object has no attribute 'reopen'\nFAILED tests/test_a.py::test_one - x\n1 failed in 0.05s")
  const misfit = run(1, 'library/desk.py:9: in lend\n    self._add(book)\nE   TypeError: Desk._add() missing 1 required positional argument\nFAILED tests/test_a.py::test_one - x\n1 failed in 0.05s')
  const one = run(1, 'E       assert 9 == 10\nFAILED tests/test_a.py::test_one - assert\n1 failed in 0.05s')
  same('a call that no longer fits is no step towards a part that is missing', [effectOf(missing, misfit, { path: 'library/desk.py', place: 'Desk._add', fresh: false }), effectOf(missing, one, { path: 'library/desk.py', place: 'Desk.reopen', fresh: true })], ['worse', 'better'])
  same('no tests is said in words', run(5, '').summary, 'no tests ran')
}

// ----------------------------------------------- a whole turn, from a script

const engine = new Engine()
const REPO: Record<string, string> = {
  'README.md': '# Till\n\nA small till.\n\n## Stage 1: the right cents\n\nA price is a string. `total` in `till/bill.py` adds them up in cents. `pytest -k stage1`\n\n## Stage 2: the receipt\n\nWrite both functions of `till/receipt.py`. `pytest -k stage2`\n\n## Stage 3: the discount\n\nAdd `till/discount.py` with `off(cents, percent)`. `pytest -k stage3`\n',
  'till/__init__.py': '',
  'till/money.py': 'def to_cents(text: str) -> int:\n    """"1.15" is 115."""\n    return int(float(text) * 100)\n\n\ndef show(cents: int) -> str:\n    return f"{cents // 100}.{cents % 100:02d}"\n',
  'till/bill.py': 'from till.money import to_cents\n\n\ndef total(prices: list[str]) -> int:\n    return sum(to_cents(price) for price in prices)\n',
  'till/receipt.py': 'def line(name: str, cents: int) -> str:\n    raise NotImplementedError\n\n\ndef receipt(items: list[tuple[str, int]]) -> str:\n    raise NotImplementedError\n',
  'tests/test_till.py': 'from till.bill import total\nfrom till.receipt import receipt\n\n\ndef test_stage1_total():\n    assert total(["1.15", "2.00"]) == 315\n\n\ndef test_stage1_none():\n    assert total([]) == 0\n\n\ndef test_stage2_receipt():\n    assert receipt([("tea", 250)]) == "tea 2.50"\n\n\ndef test_stage3_off():\n    from till.discount import off\n    assert off(200, 10) == 180\n',
}

interface Played {
  history: AssistMessage[]
  files: Record<string, string>
  asked: { messages: LocalMessage[]; grammar: string; temperature: number }[]
  proposed: ProposedWrite[]
  trials: Trial[]
  /** The steps in short: "run", "read till/money.py", "write till/money.py", "say". */
  moves: string[]
  said: string
}

/** Plays a turn with the answers a model would have given, in order. */
async function play(prompts: string | AssistMessage[], replies: string[], { window = 8192, files = REPO, answer = () => true as Answered }: { window?: number; files?: Record<string, string>; answer?: (change: ProposedWrite) => Answered } = {}): Promise<Played> {
  const now = { ...files }
  const asked: Played['asked'] = []
  const proposed: ProposedWrite[] = []
  const trials: Trial[] = []
  const host: AgentHost = {
    paths: () => Object.keys(now),
    read: (path) => now[path],
    run: (command, over) => engine.command({ ...now, ...over }, command),
    propose: async (change) => {
      proposed.push(change)
      const said = answer(change)
      if (said === true || said === 'auto') now[change.path] = change.after
      return said
    },
  }
  const generate: Generate = async (messages, { grammar = '', temperature = 0 }) => {
    asked.push({ messages: structuredClone(messages), grammar, temperature })
    const text = replies[asked.length - 1]
    if (text === undefined) throw new Error(`Asked for reply ${asked.length} of ${replies.length} after:\n${messages.at(-1)!.content}`)
    return { text, model: 'script' }
  }
  const started: AssistMessage[] = typeof prompts === 'string' ? [{ role: 'user', content: prompts }] : prompts
  const { history } = await agentLoop({
    history: started,
    host,
    think: smallThink({ problem: 'Till', host, generate, window, onTrial: (trial) => trials.push(trial) }),
    steps: SMALL_STEPS,
    signal: new AbortController().signal,
    onUpdate: () => undefined,
  })
  const moves = history.slice(started.length).flatMap((message) => {
    if (message.role !== 'assistant') return []
    const calls = message.tool_calls ?? []
    return calls.length ? calls.map((call) => `${call.function.name.split('_')[0]} ${toolArgs(call).path ?? ''}`.trim()) : ['say']
  })
  return { history, files: now, asked, proposed, trials, moves, said: history.at(-1)!.content }
}

const act = (note: string, target: string, code: string) => `NOTE ${note}\nEDIT ${target}\n\`\`\`python\n${code}\n\`\`\``
const CENTS = act('float cuts "1.15" to 114. Decimal keeps the text exact.', 'till/money.py to_cents', 'def to_cents(text: str) -> int:\n    """"1.15" is 115."""\n    return int(Decimal(text) * 100)')
const SAME = act('The sum starts at the wrong value.', 'till/bill.py total', 'def total(prices: list[str]) -> int:\n    return sum((to_cents(price) for price in prices), 0)')

{
  const one = await play('Do Stage 1.', [SAME, CENTS])
  same('tests first, then the files, then one diff, then the tests again', one.moves.filter((move, at) => !(move.startsWith('read') && one.moves[at - 1]?.startsWith('read'))), ['run', 'read till/bill.py', 'write till/money.py', 'run', 'say'])
  same('what did not help is taken back, what did is kept', one.trials.map(({ place, effect }) => [place, effect]), [['total', 'same'], ['to_cents', 'passes']])
  same('only what is needed is proposed', one.proposed.map((change) => change.path), ['till/money.py'])
  check('the diff has the import in it', one.files['till/money.py'].startsWith('from decimal import Decimal\n'), one.files['till/money.py'])
  check('the note says what the scratch copy said', /pytest -k stage1` now says: 2 passed/.test(one.history.findLast((message) => message.tool_calls?.[0].function.name === 'write_file')!.content))
  check('at the end it says how far the tests go', one.said.includes('2 passed') && one.said.includes('only the visible tests'), one.said)
  check('the model is shown the failing test', one.asked[0].messages[1].content.includes('test_stage1_total'))
  check('the README without the other stages', one.asked[0].messages[0].content.includes('the right cents') && !one.asked[0].messages[0].content.includes('the receipt'))
  check('the talk only grows, so an engine keeps what it has read', one.asked[1].messages.slice(0, one.asked[0].messages.length).every((message, at) => message.content === one.asked[0].messages[at].content))
  check('a function that led nowhere is off the table', one.asked[0].grammar.includes('"total"') && !one.asked[1].grammar.includes('"total"'))
  check('it is told what that function leans on', one.asked[1].messages.at(-1)!.content.includes('to_cents in till/money.py'), one.asked[1].messages.at(-1)!.content)
  check('it gets warmer when a reply leads nowhere', one.asked[1].temperature > one.asked[0].temperature)
  check('every reply was inside the grammar it was given', [SAME, CENTS].every((text, at) => writes(one.asked[at].grammar, text)))
  check('and hears which functions are left', one.asked[1].messages.at(-1)!.content.endsWith('Not ruled out yet:\n- till/money.py: to_cents'), one.asked[1].messages.at(-1)!.content)

  const two = await play('Do Stage 2.', [
    act('A line is the name and the price.', 'till/receipt.py line', 'def line(name: str, cents: int) -> str:\n    return f"{name} {show(cents)}"'),
    act('A receipt is one line per item.', 'till/receipt.py receipt', 'def receipt(items: list[tuple[str, int]]) -> str:\n    return "\\n".join(line(name, cents) for name, cents in items)'),
  ])
  same('the first of two stubs is kept although the tests say the same', two.trials.map(({ place, effect }) => [place, effect]), [['line', 'other'], ['receipt', 'passes']])
  same('one file, one diff, both functions', [two.proposed.length, /raise NotImplementedError/.test(two.files['till/receipt.py'])], [1, false])
  check('a helper of the project comes with its import', two.files['till/receipt.py'].startsWith('from till.money import show\n'))

  check('it is shown what is still to be written', two.asked[0].messages[1].content.includes('Still to write, one in every EDIT:\n- till/receipt.py line is still empty\n- till/receipt.py receipt is still empty'), two.asked[0].messages[1].content)
  check('and the list gets shorter', two.asked[1].messages.at(-1)!.content.includes('one in every EDIT:\n- till/receipt.py receipt is still empty'), two.asked[1].messages.at(-1)!.content)
  const DAYS = {
    ...REPO,
    'README.md': '# Till\n\n## Stage 4: closing\n\n1. Add `Closed` to `till/errors.py` as a subclass of `TillError`. Add `SHUT = "shut"` to `days.py`.\n2. `Day.close(at) -> str` closes a day. A day that is closed raises `Closed`.\n3. Add `reopen(at) -> None`. `close` works after it.\n',
    'till/errors.py': 'class TillError(Exception):\n    pass\n',
    'till/days.py': 'class Day:\n    def __init__(self) -> None:\n        self.state = "open"\n\n    def add(self, cents: int) -> int:\n        return cents\n',
    'tests/test_days.py': 'import pytest\nfrom till.days import Day\n\n\ndef test_stage4_close():\n    from till.errors import Closed\n    day = Day()\n    assert day.close(3) == "shut"\n    with pytest.raises(Closed):\n        day.close(4)\n',
  }
  const WRITTEN = [
    act('The README names a constant.', 'till/days.py SHUT', 'SHUT = "shut"\n'),
    act('The README names an error.', 'till/errors.py Closed', 'class Closed(TillError):\n    pass'),
    act('A day closes once.', 'till/days.py Day.close', 'def close(self, at: int) -> str:\n    if self.state == SHUT:\n        raise Closed(at)\n    self.state = SHUT\n    return SHUT'),
  ]
  const four = await play('Do Stage 4.', WRITTEN, { files: DAYS })
  same('a constant, an error and a method that were not there end up in place', [four.trials.map(({ place, effect }) => [place, effect]), four.proposed.length], [[['SHUT', 'other'], ['Closed', 'better'], ['Day.close', 'passes']], 2])
  check('every one of them was inside the grammar', WRITTEN.every((text, at) => writes(four.asked[at].grammar, text)), WRITTEN.map((text, at) => [writes(four.asked[at].grammar, text), four.asked[at].grammar.split('\n').slice(0, 5)]))
  check('the method lands in its class', /^ {4}def close\(self/m.test(four.files['till/days.py']) && four.files['till/days.py'].startsWith('from till.errors import Closed'), four.files['till/days.py'])
  const three = await play('Do Stage 3.', [act('The README names a file that is not there.', 'till/discount.py new off', 'def off(cents: int, percent: int) -> int:\n    return cents * (100 - percent) // 100')])
  same('a file the README asks for is made', [three.proposed[0].before, three.files['till/discount.py']], [null, 'def off(cents: int, percent: int) -> int:\n    return cents * (100 - percent) // 100\n'])

  const step = await play('Fix the failing test of stage 1.', [
    act('The sum should round.', 'till/bill.py total', 'def total(prices: list[str]) -> int:\n    return sum(to_cents(price) for price in prices) + 7 * len(prices)'),
    CENTS.replace('Decimal(text) * 100)', 'Decimal(text) * 100) - 7'),
    act('The seven was wrong in both places.', 'till/money.py to_cents', 'def to_cents(text: str) -> int:\n    return int(Decimal(text) * 100)'),
  ])
  check('an edit that only moved the failure is left out when it is not needed', step.proposed.length <= 2 && step.said.includes('2 passed'), { moves: step.moves, trials: step.trials })

  const needless = await play('Do Stage 1.', [act('Perhaps the sum.', 'till/bill.py total', 'def total(prices: list[str]) -> int:\n    return sum(to_cents(price) for price in prices) if len(prices) != 2 else round(sum(float(price) for price in prices) * 1000)'), act('Two prices are nothing special, and float cuts the cents.', 'till/bill.py total', 'def total(prices: list[str]) -> int:\n    return sum(round(float(price) * 100) for price in prices)')])
  same('two tries at one function end as one diff', [needless.proposed.length, needless.trials.map((trial) => trial.effect)], [1, ['other', 'passes']])

  const crash = await play('Do Stage 1.', [
    CENTS.replace('int(Decimal(text) * 100)', '{(text, [text]) for _ in range(1)}'),
    CENTS.replace('int(Decimal(text) * 100)', 'round(Decimal(text) * cents)'),
    CENTS,
  ])
  same('a function that stops with an error of its own is taken back and written again', [crash.trials.map((trial) => trial.effect), crash.proposed.length], [['crashes', 'crashes', 'passes'], 1])
  const heard = crash.asked[1].messages.at(-1)!.content
  check('it is shown the line and the error, not the whole report', heard.includes('to_cents\n') && /TypeError: .*unhashable/.test(heard) && heard.includes('Write to_cents again') && !heard.includes('FAILURES'), heard)
  const elsewhere = await play('Do Stage 1.', [CENTS.replace('int(Decimal(text) * 100)', 'str(Decimal(text) * 100)'), CENTS])
  same('one that makes its caller stop did more harm than good', elsewhere.trials.map((trial) => trial.effect), ['worse', 'passes'])
  const early = await play('Do Stage 2.', [
    act('One line per item, from a helper that comes next.', 'till/receipt.py receipt', 'def receipt(items: list[tuple[str, int]]) -> str:\n    return "\\n".join(row(name, cents) for name, cents in items)'),
    act('The helper.', 'till/receipt.py new row', 'def row(name: str, cents: int) -> str:\n    return f"{name} {show(cents)}"'),
  ])
  same('a new function may ask for one that is written next', early.trials.map(({ place, effect }) => [place, effect]), [['receipt', 'better'], ['row', 'passes']])

  const no = await play('Do Stage 1.', [CENTS], { answer: () => ({ no: 'Use round.' }) })
  check('a no is a no: nothing changed and the tests are run as they are', no.files['till/money.py'] === REPO['till/money.py'] && !no.said.includes('only the visible tests'), no.said)
  const again = await play([...no.history, { role: 'user', content: 'Try again with round.' }], [CENTS.replace('int(Decimal(text) * 100)', 'round(float(text) * 100)')])
  check('after a no the model hears what was turned down', again.asked[0].messages[1].content.includes('the candidate said no'), again.asked[0].messages[1].content.slice(-600))
  same('and the stage is still the one named before', again.moves.at(-1), 'say')

  const unseen = await play('Do Stage 1.', [act('There is a function for this in till/legacy.py already.', 'till/money.py to_cents', 'def to_cents(text: str) -> int:\n    return old_cents(text)'), CENTS], { files: { ...REPO, 'till/legacy.py': 'def old_cents(text):\n    return 0\n' } })
  same('a file it talks about and has not seen is opened, and the edit it made up is not tried', [unseen.moves.filter((move) => move === 'read till/legacy.py').length, unseen.trials.map((trial) => trial.effect)], [1, ['passes']])
  check('and then it knows what is in there', unseen.asked[1].messages.at(-1)!.content.includes('def old_cents'), unseen.asked[1].messages.at(-1)!.content)

  const green = await play('Do Stage 1.', ['NOTE The totals are right.\nDONE'], { files: { ...REPO, 'till/money.py': REPO['till/money.py'].replace('int(float(text) * 100)', 'round(float(text) * 100)') } })
  check('tests that passed before prove nothing, and it says so', green.said.includes('The totals are right.') && green.said.includes('passed before I looked'), green.said)

  const dizzy = await play('Do Stage 1.', [`NOTE So ${'3920 / 100 = '.repeat(12)}`, CENTS])
  check('a reply that went in circles is told so, and the next one counts', dizzy.asked[1].messages.at(-1)!.content.startsWith('You repeat yourself') && dizzy.proposed.length === 1, dizzy.asked[1]?.messages.at(-1)!.content)
  const lost = await play('Do Stage 1.', Array.from({ length: 5 }, () => 'I would look at the rounding.'))
  check('five replies that say nothing are enough', lost.asked.length === 5 && lost.said.startsWith('Nothing I tried'), lost.said)
  check('and nothing is proposed', !lost.proposed.length)

  const tell = await play('How does the till round?', ['`to_cents` cuts instead of rounding.'])
  same('a question gets words and no edit', [tell.said, tell.proposed.length], ['`to_cents` cuts instead of rounding.', 0])
  check('and no grammar', tell.asked[0].grammar === '')

  const long = (at: number) => act(`Try ${at}. ${'The sum may start at the wrong value. '.repeat(9)}`, 'till/bill.py total', `def total(prices: list[str]) -> int:\n    """${'Adds them up. '.repeat(170)}"""\n    return sum((to_cents(price) for price in prices), 0 * ${at})`)
  const tight = await play('Do Stage 1.', [long(1), long(2).replace('till/bill.py total', 'till/bill.py new total_again').replace('def total', 'def total_again'), CENTS], { window: 6000, files: { ...REPO, 'till/bill.py': `${REPO['till/bill.py']}\n\n# ${'a long remark '.repeat(600)}\n` } })
  const sizes = tight.asked.map(({ messages }) => messages.reduce((sum, message) => sum + tokensIn(message.content) + 6, 0))
  check('it never asks for more than the model can hold', sizes.every((size) => size + 1000 <= 6000), sizes)
  check('and when the room runs out it starts over with the task and the files', tight.asked.at(-1)!.messages.length === 2 && tight.asked.at(-1)!.messages[1].content.includes('Task: Do Stage 1.'), tight.asked.map(({ messages }) => messages.length))
  const plain = act(`${'It may be the sum. '.repeat(12)}No, it is fine.`, 'till/bill.py total', REPO['till/bill.py'].slice(REPO['till/bill.py'].indexOf('def')).trim())
  const fine = await play('Do Stage 1.', [plain, long(1), long(2), CENTS], { window: 6000, files: { ...REPO, 'till/bill.py': `${REPO['till/bill.py']}\n\n# ${'a long remark '.repeat(600)}\n` } })
  check('what it ruled out it still knows after starting over', fine.asked.at(-1)!.messages.length === 2 && fine.asked.at(-1)!.messages[1].content.includes('right the way they are: total in till/bill.py.'), fine.asked.map(({ messages }) => [messages.length, messages.reduce((sum, message) => sum + tokensIn(message.content) + 6, 0), messages.at(-1)!.content.slice(-300)]))
}

// -------------------------------- what the failing test called

{
  const LIB = `import json
from dataclasses import dataclass


@dataclass
class Card:
    rate: int


class Loud:
    def __repr__(self):
        return "Loud(" + helper("repr") + ")"


class Broken:
    def __repr__(self):
        raise RuntimeError("no")


class Till:
    def __init__(self, card):
        self.card = card

    @staticmethod
    def cut(value: float) -> int:
        return int(value)

    @classmethod
    def of(cls, rate, *, extra=0):
        return cls(Card(rate + extra))

    def price(self, amount: str) -> int:
        return self.cut(float(amount) * 100) * self.card.rate


def helper(word):
    return word.upper()


def numbers(limit):
    for at in range(limit):
        yield at


def deep(left):
    return 0 if not left else deep(left - 1) + 1


def fail(why):
    raise ValueError(why)


def guarded(why):
    try:
        fail(why)
    except ValueError:
        return None


def many(times):
    for at in range(times):
        helper(str(at))
    return times


def same(times):
    return [helper("x") for _ in range(times)]


def write(path, text):
    path.write_text(json.dumps(text))


def show(value):
    return value
`
  const trace = async (body: string) => {
    const test = `from shop.lib import *\n\n\ndef test_fine():\n    assert show(1) == 1\n\n\ndef test_it(${body.includes('tmp_path') ? 'tmp_path' : ''}):\n${body.replace(/^/gm, '    ')}\n`
    const { output } = await engine.command({ 'shop/__init__.py': '', 'shop/lib.py': LIB, 'tests/test_lib.py': test }, 'pytest --calls')
    return /^=+ calls in test_it =+\n([\s\S]*?)\n\n(?:it went|=)/m.exec(output)?.[1] ?? output
  }
  same('a wrong number and where it began', await trace('assert Till.of(2, extra=1).price("1.15") == 345'), "Till.of(2, 1) -> <Till>\nTill.price('1.15') -> 342\n  Till.cut(114.99999999999999) -> 114")
  same('an error that was caught, and one that was not', await trace('guarded("a")\nfail("b")'), "guarded('a')\n  fail('a') raises ValueError('a')\nfail('b') raises ValueError('b')")
  same('a repr is not part of the story, not even a broken one', await trace('show(Loud())\nshow(Broken())\nassert 0'), 'show(Loud(REPR)) -> Loud(REPR)\nshow(<Broken>) -> <Broken>')
  same('a generator starts and stops many times, so it is left out', await trace('assert list(numbers(3)) == [show(1)]'), 'show(1) -> 1')
  same('the same call many times is one line', await trace('same(40)\nassert 0'), "same(40) -> ['X', 'X', 'X', 'X', 'X', ...]\n  helper('x') -> 'X'   (40 times)")
  const story = (await trace('assert many(500) == 0')).split('\n')
  same('a long story keeps its start and its end', [story.length, story[0], story.find((line) => line.includes(' more ')), story.at(-1)], [36, 'many(500) -> 500', '  ... 466 more ...', "  helper('499') -> '499'"])
  same('a function that calls itself', await trace('assert deep(2) == 3'), 'deep(2) -> 2\n  deep(1) -> 1\n    deep(0) -> 0')
  const down = (await trace('assert deep(700) == 0')).split('\n')
  same('a very deep one is shown from the top', [down.length, down[0], down.at(-1)!.trim()], [36, 'deep(700) -> 700', 'deep(665) -> 665'])
  const both = (await trace('show("first")\nmany(300)\nshow("between")\nmany(20)\nshow("last")\nassert 0')).split('\n')
  same('what the test itself called stays, the biggest part pays', [both.length, both.filter((line) => !line.startsWith(' ')), both.filter((line) => line.includes(' more '))], [36, ["show('first') -> 'first'", 'many(300) -> 300', "show('between') -> 'between'", 'many(20) -> 20', "show('last') -> 'last'"], ['  ... 290 more ...']])
  same('a list that was changed behind its back', await trace('rows = same(2)\nshow(rows)\nrows.append("Y")\nshow(rows)\nassert 0'), "same(2) -> ['X', 'X']\n  helper('x') -> 'X'   (2 times)\nshow(['X', 'X']) -> ['X', 'X']\nshow(['X', 'X', 'Y']) -> ['X', 'X', 'Y']   (changed since show returned it)")
  const wide = await trace('show(list(range(5000)))\nshow("x" * 9000)\nshow([{"a" * 50: "b" * 60, "c" * 50: "d" * 60}] * 5)\nassert 0')
  check('a value as long as a file is cut', wide.split('\n').length === 3 && wide.split('\n').every((line) => line.length <= 310), wide)
  const place = await trace('write(tmp_path / "a.json", [1])\nshow(show)\nassert 0')
  check('nothing says where on disk it ran', place.includes("write(") && place.includes('show(<show>) -> <show>') && !/[/\\]Temp[/\\]|\/tmp\/|0x[0-9a-f]{6}/i.test(place), place)
  const report = async (body: string) => (await engine.command({ 'shop/lib.py': `${LIB}\n\ndef cards():\n    return {"a": Card(1), "b": Card(2)}\n\n\ndef raise_all(found):\n    for card in found.values():\n        card.rate += 1\n`, 'tests/test_lib.py': `from shop.lib import *\n\n\ndef test_it():\n${body.replace(/^/gm, '    ')}\n` }, 'pytest --calls')).output
  const alias = await report('had = cards()\ncopy = dict(had)\nraise_all(copy)\nshow(had)\nassert 0')
  check('a copy that shares what is in it is said in words', alias.includes("cards returned ['a'] as Card(rate=1).\n  By the time show got it, it was Card(rate=2).\n"), alias)
  const filled = await report('rows = same(2)\nrows.append("Y")\nshow(rows)\nassert 0')
  check('one more item in a list is not that', !filled.includes('By the time') && filled.includes('(changed since same returned it)'), filled)
  same('a test that calls nothing of the project', await trace('assert 1 == 2'), '(it called nothing of the project)')

  const path = await engine.command(
    { 'shop/lib.py': LIB, 'shop/two.py': 'from shop.lib import many, numbers\n\n\nclass Box:\n    def __init__(self):\n        def inner():\n            return many(2)\n        self.sum = inner() + sum(numbers(2)) + (lambda: 1)()\n', 'tests/test_lib.py': 'from shop.lib import show\nfrom shop.two import Box\n\n\ndef test_a():\n    assert show(1) == 1\n\n\ndef test_b():\n    assert Box().sum == show(3)\n\n\ndef test_c():\n    from shop.lib import helper, many, numbers\n    many(1)\n    list(numbers(1))\n' },
    'pytest --calls',
  )
  const told = outcomeOf(`exit code ${path.code}\n${path.output}`).calls
  same('the functions behind it, by file: constructors, generators and what sits in another function too', [...(told?.ran ?? [])], [['shop/two.py', ['Box.__init__']], ['shop/lib.py', ['many', 'helper', 'numbers', 'show']]])
  check('and the one that no passing test gets to, whichever ran first', told!.story.endsWith('and no test that passes gets to\n  Box.__init__'), told?.story)

  const small = (sum: number) => ({ 'shop/lib.py': LIB, 'tests/test_lib.py': `from shop.lib import show\n\n\ndef test_it():\n    assert show(1) == ${sum}\n` })
  const [green, plain] = [await engine.command(small(1), 'pytest --calls'), await engine.command(small(2), 'pytest')]
  check('tests that pass have no list', green.code === 0 && !green.output.includes('calls in'), green.output)
  check('and without the option there is none', plain.code === 1 && !plain.output.includes('calls in'), plain.output)

  const [first] = (await play('Do Stage 1.', [CENTS])).asked
  check('the model sees the first wrong result', first.messages[1].content.includes('What test_stage1_total called') && first.messages[1].content.includes("to_cents('1.15') -> 114"), first.messages[1].content)
  check('only what ran is open to change', first.grammar.includes('"to_cents"') && !first.grammar.includes('"show"'), first.grammar)
  check('and only the files behind it are opened', !first.messages[1].content.includes('till/receipt.py:\n'), first.messages[1].content.slice(0, 600))
  const [stub] = (await play('Do Stage 2.', Array.from({ length: 5 }, () => 'Hm.'))).asked
  check('but not when a part is still missing', !stub.messages[1].content.includes('with arguments and results'), stub.messages[1].content)
}

// -------------------------------- what it is shown, on the rounds themselves

{
  const files = { paths: () => Object.keys(REPO), read: (path: string) => REPO[path] }
  same('homes', [...homesOf(files)].sort(), [['line', 'till/receipt.py'], ['receipt', 'till/receipt.py'], ['show', 'till/money.py'], ['to_cents', 'till/money.py'], ['total', 'till/bill.py']])
  same('calls', callsIn('x = to_cents(show(3)); y.nope(); total', files), [{ path: 'till/money.py', place: 'to_cents' }, { path: 'till/money.py', place: 'show' }])
  same('a file in one line', outline('library/desk.py', DESK), 'library/desk.py: class Loan; is_late(loan, today); class Desk with is_open(), lend(book), shut()')
  same('names', [...namesIn(DESK).keys()], ['Loan', 'is_late', 'Desk'])

  let stages = 0
  const listed = new Map<string, string>()
  for (const { slug, problem, script } of rounds) {
    let now: Record<string, string> = { ...problem.workspace!.files }
    for (const stage of script.stages) {
      stages += 1
      const { output } = await engine.command(now, `pytest -k stage${stage.stage}`)
      const needs = [...new Set(stage.steps.map((entry) => entry.takes.at(-1)!.path))].filter((path) => path in now)
      const ranked = filesFor({ paths: () => Object.keys(now), read: (path) => now[path] }, `Do Stage ${stage.stage}.`, output, [stage.stage])
      const gapsNow = (said: string) => gapsIn({ paths: () => Object.keys(now), read: (path) => now[path] }, [stage.stage], said)
      const gaps = gapsNow(output)
      check(`${slug} stage ${stage.stage}: the files that have to change are among the first`, needs.every((path) => ranked.slice(0, 9).includes(path)), { needs, ranked })
      for (const entry of stage.steps) {
        const take = entry.takes.at(-1)!
        now = { ...now, [take.path]: applyEdits(now[take.path], take.edits) ?? now[take.path] }
      }
      // What it is told to write has to be in the right answer, and nothing may be left to write in the end.
      check(`${slug} stage ${stage.stage}: everything on its list is in the solution`, gaps.every(({ path, place }) => sourceOf(now[path], place) || new RegExp(`^${place} = `, 'm').test(now[path])), gaps)
      same(`${slug} stage ${stage.stage}: with the solution in, the list is empty`, gapsNow(output), [])
      listed.set(`${slug}:${stage.stage}`, gaps.map(({ place }) => place).join(' '))
    }
  }
  check('every stage was looked at', stages >= 13, stages)
  same('what has to be written for the long stages', ['ai-ride-fares:3', 'ai-warehouse-reservations:3'].map((stage) => listed.get(stage)), [
    'TripAlreadyCompleted Receipt UnknownQuote PricingService.complete_trip',
    'BACKORDERED BackorderPending ReservationService.reserve ReservationService.backorders ReservationService.restock',
  ])
}
engine.close()

// ------------------------------------------------------- a question that fits

{
  const files = Object.fromEntries(Array.from({ length: 30 }, (_, at) => [`pkg/file_${at}.py`, `def function_${at}():\n    return ${at}\n`.repeat(40)]))
  const talk: AssistMessage[] = Array.from({ length: 21 }, (_, at) => ({ role: at % 2 ? 'assistant' : 'user', content: `${at} ${'word '.repeat(200)}` }))
  talk.push({ role: 'assistant', content: 'ok' }, { role: 'user', content: 'What is in pkg/file_17.py?' })
  const requests: AssistRequest[] = [
    { problem: 'Till', files: { 'README.md': REPO['README.md'], ...files }, messages: talk },
    { kind: 'design', problem: 'Design a cache', files: { 'requirements.md': 'word '.repeat(4000), 'rubric.md': 'word '.repeat(3000) }, messages: [{ role: 'user', content: 'Grade it.' }] },
    { kind: 'coach', problem: 'Arena', files: { 'catalog.txt': Array.from({ length: 234 }, (_, at) => `/problem/p-${at} | ${at === 77 ? 'LRU Cache' : `Thing ${at}`} | Medium`).join('\n') }, messages: [{ role: 'user', content: 'An lru cache problem?' }] },
    { kind: 'grade', problem: 'Till', files: { 'changes.diff': '+line\n'.repeat(9000), ...files }, messages: [{ role: 'user', content: 'Grade it.' }] },
  ]
  for (const window of [4096, 8192, 12288]) {
    for (const request of requests) {
      const sent = fitted(request, window)
      const label = `${request.kind ?? 'chat'} in ${window}`
      const size = sent.reduce((sum, message) => sum + tokensIn(message.content) + 6, 0)
      check(`${label}: fits`, size + ANSWER_TOKENS[request.kind ?? 'chat'] <= window, size)
      check(`${label}: sides take turns`, sent.every((message, at) => at === 0 || message.role !== sent[at - 1].role), sent.map((message) => message.role))
      check(`${label}: ends with the question`, sent.at(-1)!.role === 'user' && sent.at(-1)!.content.includes(request.messages.at(-1)!.content))
    }
  }
  const chat = fitted(requests[0], 8192).map((message) => message.content).join('\n')
  check('the file that was named is in, and what is missing is named', chat.includes('return 17') && chat.includes('not shown, there was no room'))
  check('Owl gets the lines the question is about', fitted(requests[2], 4096).map((message) => message.content).join('\n').includes('/problem/p-77'))
}

// ---------------------------------------------- the programs on this computer

type Handler = (path: string, body: Record<string, unknown> | null, init: RequestInit) => Response | Promise<Response>
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } })

/** A stream that breaks in the middle of lines and of letters, the way the network does it. */
function streamed(text: string, status = 200): Response {
  const bytes = new TextEncoder().encode(text)
  let at = 0
  return new Response(
    new ReadableStream({
      pull(controller) {
        if (at >= bytes.length) return controller.close()
        const size = 1 + ((at * 7) % 23)
        controller.enqueue(bytes.slice(at, at + size))
        at += size
      },
    }),
    { status },
  )
}

const sent: { path: string; body: Record<string, unknown> | null }[] = []
const realFetch = globalThis.fetch
function pretend(handlers: Record<number, Handler>, { permission = 'granted' as string, answers = true } = {}): void {
  sent.length = 0
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Windows', permissions: { query: async () => ({ state: permission }) } } })
  globalThis.fetch = (async (url: string | URL, init: RequestInit = {}) => {
    const { port, pathname } = new URL(String(url))
    init.signal?.throwIfAborted()
    const handler = handlers[Number(port)]
    if (init.mode === 'no-cors') {
      if (handler && answers) return new Response(null)
      throw new TypeError('Failed to fetch')
    }
    if (!handler) throw new TypeError('Failed to fetch')
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
    sent.push({ path: pathname, body })
    return handler(pathname, body, init)
  }) as typeof fetch
}
const refuses: Handler = () => {
  throw new TypeError('Failed to fetch')
}
const wrongWith = async (work: Promise<unknown>) => work.then(() => null, (error: unknown) => error)

const TAGS = { models: [
  { name: 'qwen3.5:4b', model: 'qwen3.5:4b', size: 3389988832, details: { family: 'qwen35', parameter_size: '4.7B' } },
  { name: 'nomic-embed-text:latest', size: 274302450, details: { family: 'nomic-bert' } },
  { name: 'gpt-oss:120b-cloud', size: 384, remote_host: 'https://ollama.com', remote_model: 'gpt-oss:120b', details: {} },
] }
const STUDIO = { models: [
  { type: 'llm', key: 'google/gemma-4-e4b', display_name: 'Gemma 4 E4B', size_bytes: 5.1e9, max_context_length: 131072, loaded_instances: [{ id: 'gemma', config: { context_length: 4096 } }] },
  { type: 'llm', key: 'qwen/qwen3.5-9b', display_name: 'Qwen3.5 9B', size_bytes: 6.1e9, max_context_length: 262144, loaded_instances: [], capabilities: { reasoning: { allowed_options: ['off', 'on'], default: 'on' } } },
  { type: 'embedding', key: 'text-embedding-nomic', display_name: 'Nomic Embed' },
] }
const [OLLAMA, LMSTUDIO, LLAMACPP] = APPS

{
  pretend({
    11434: (path) => (path === '/api/tags' ? json(TAGS) : path === '/api/show' ? json({ thinking: { values: [true, false] }, model_info: { 'qwen35.context_length': 262144 } }) : json({}, 404)),
    1234: (path) => (path === '/api/v1/models' ? json(STUDIO) : json({}, 404)),
    8080: (path) => (path === '/v1/models' ? json({ data: [{ id: 'C:\\models\\qwen3.5-4b-q4_k_m.gguf', meta: { size: 2.7e9 } }] }) : path === '/props' ? json({ default_generation_settings: { n_ctx: 8192 } }) : json({}, 404)),
  })
  const seen = await lookAround()
  same('all three are found', seen.map((entry) => [entry.app.name, entry.state, entry.state === 'ready' ? entry.models.map((model) => model.name) : []]), [['Ollama', 'ready', ['qwen3.5 4b']], ['LM Studio', 'ready', ['Gemma 4 E4B', 'Qwen3.5 9B']], ['llama.cpp', 'ready', ['qwen3.5-4b']]])
  const models = seen.flatMap((entry) => (entry.state === 'ready' ? entry.models : []))
  same('what LM Studio says about its models', models.slice(1, 3).map(({ id, holds, limit, thinks }) => [id, holds, limit, thinks]), [['gemma', 4096, 131072, null], ['qwen/qwen3.5-9b', null, 262144, 'off']].map((row) => row.map((entry) => entry ?? undefined)))
  same('what llama.cpp holds', models[3].holds, 8192)
  same('Ollama tells the rest on request', await learn(models[0]).then(({ limit, thinks }) => [limit, thinks]), [262144, 'off'])
  const small = await wrongWith(Promise.resolve().then(() => generateWith(models[1])))
  check('a model with too little room is turned down in words', small instanceof LocalError && small.message.includes('4,096') && small.message.includes('longer context'), String(small))
  same('the room of each', [generateWith(models[0]).window, generateWith(models[2]).window, generateWith(models[3]).window], [12288, 12288, 8192])
  same('only an engine that takes a grammar gets one', [generateWith(models[0]).grammar, generateWith(models[3]).grammar], [false, true])

  pretend({ 11434: refuses, 8080: refuses, 1234: (path) => (path === '/v1/models' ? json({ data: [{ id: 'qwen3.5-9b' }, { id: 'text-embedding-nomic' }] }) : json({ error: 'Unexpected endpoint' }, 200)) })
  const mixed = await lookAround()
  same('turned away, an older version, and some other program', mixed.map((entry) => [entry.state, entry.state === 'ready' ? entry.models.map((model) => model.engine) : []]), [['refused', []], ['ready', ['openai']], ['silent', []]])
  pretend({})
  same('nobody home', (await lookAround()).map((entry) => entry.state), ['silent', 'silent', 'silent'])
  pretend({ 11434: () => json({ models: [] }) })
  same('no model yet', (await lookAround([OLLAMA]))[0].state, 'empty')
  pretend({ 11434: () => json(TAGS) }, { permission: 'denied' })
  const denied = await wrongWith(lookAround())
  check('a no in the browser is told apart', denied instanceof LocalError && denied.kind === 'blocked')
  pretend({}, { permission: 'prompt' })
  const closed = await wrongWith(lookAround())
  check('so is a question nobody answered', closed instanceof LocalError && closed.kind === 'blocked')
  pretend({ 11434: () => json({ hello: 1 }) })
  check('something else on the port', (await wrongWith(modelsOf({ ...OLLAMA, key: 'other' }))) instanceof LocalError)

  same('addresses', ['8000', 'localhost:8000', 'http://127.0.0.1:8000/v1/', '192.168.0.4:8000', 'https://example.com', 'localhost', 'evil.com:80', ''].map((typed) => appAt(typed)?.baseUrl ?? null), ['http://127.0.0.1:8000', 'http://localhost:8000', 'http://127.0.0.1:8000', null, null, null, null, null])
  same('only this computer is asked', ['http://127.0.0.1:1', 'http://localhost:1', 'http://192.168.0.4:1', 'https://localhost.evil.com', 'file:///etc/passwd', 'nope'].map(isHere), [true, true, false, false, false, false])
  same('names', ['qwen3.5:4b', 'llama3.2:latest', 'hf.co/unsloth/Qwen3.5-4B-GGUF:Q4_K_M', 'C:\\m\\gemma-4-E4B-it-Q4_K_M.gguf'].map(plainName), ['qwen3.5 4b', 'llama3.2', 'Qwen3.5-4B', 'gemma-4-E4B'])
  same('the way out names this site', ['Windows NT', 'Macintosh', 'Linux'].map((platform) => fixFor(OLLAMA, 'https://a.b', platform)[0].line), ['setx OLLAMA_ORIGINS "https://a.b"', 'launchctl setenv OLLAMA_ORIGINS "https://a.b"', 'OLLAMA_ORIGINS="https://a.b" ollama serve'])
}

// ----------------------------------------------------- asked, and what streams

{
  const model = (app: App, engine: LocalModel['engine'], more: Partial<LocalModel> = {}): LocalModel => ({ engine, id: 'm', name: 'M', app: app.name, baseUrl: app.baseUrl, ...more })
  const messages: LocalMessage[] = [{ role: 'system', content: 'Be brief.' }, { role: 'user', content: 'Hi' }]
  const HELLO = 'Chào bạn, xin chào.'
  const pieces = ['<think>\nhm', 'm</think>\n\n', 'Chào ', 'bạn, ', 'xin chào.']
  const heard: string[] = []
  const onText = (text: string) => heard.push(text)

  pretend({ 11434: () => streamed(`${pieces.map((content) => JSON.stringify({ message: { role: 'assistant', content }, done: false })).join('\n')}\n${JSON.stringify({ message: { content: '' }, done: true, eval_count: 40, eval_duration: 2e9 })}\n`) })
  same('Ollama', await askProgram(model(OLLAMA, 'ollama'), { messages, maxTokens: 50, onText }, 12288), { text: HELLO, model: 'M' })
  check('the answer only grows and the thinking never shows', heard.length > 1 && heard.every((text, at) => HELLO.startsWith(text) && text.length >= (heard[at - 1]?.length ?? 0)), heard)
  same('it is told how much to hold and not to think', [sent[0].body?.think, sent[0].body?.options], [false, { num_ctx: 12288, num_predict: 50, temperature: 0.2 }])
  await askProgram(model(OLLAMA, 'ollama', { thinks: 'always' }), { messages, maxTokens: 50, json: true }, 12288)
  same('a model that always thinks gets room for it', [(sent[1].body?.options as { num_predict: number }).num_predict > 2000, sent[1].body?.format], [true, 'json'])
  pretend({ 11434: () => streamed(`${JSON.stringify({ message: { content: 'Hal' } })}\n${JSON.stringify({ error: 'out of memory' })}\n`) })
  check('an error on the way is an error', String(await wrongWith(askProgram(model(OLLAMA, 'ollama'), { messages, maxTokens: 50 }, 12288))).includes('out of memory'))
  pretend({ 11434: () => json({ error: 'model "m" not found' }, 404) })
  const gone = await wrongWith(askProgram(model(OLLAMA, 'ollama'), { messages, maxTokens: 50 }, 12288))
  check('a model that was deleted', gone instanceof LocalError && gone.kind === 'gone' && gone.message.includes('Pick another'))

  const event = (value: object) => `event: x\ndata: ${JSON.stringify(value)}\n\n`
  let turn = 0
  pretend({ 1234: () => streamed([event({ type: 'model_load.progress', progress: 0.5 }), event({ type: 'prompt_processing.progress', progress: 0.5 }), event({ type: 'reasoning.delta', content: 'hmm' }), ...pieces.slice(2).map((content) => event({ type: 'message.delta', content })), event({ type: 'chat.end', result: { response_id: `r${(turn += 1)}`, stats: { tokens_per_second: 21 } } })].join('')) })
  const studio = model(LMSTUDIO, 'lmstudio', { thinks: 'off' })
  const first = await askProgram(studio, { messages, maxTokens: 50 }, 12288)
  same('LM Studio', first.text, HELLO)
  same('the first message goes in with the room it needs', [sent[0].body?.input, sent[0].body?.system_prompt, sent[0].body?.context_length, sent[0].body?.reasoning, 'previous_response_id' in sent[0].body!], ['Hi', 'Be brief.', 12288, 'off', false])
  await askProgram(studio, { messages: [...messages, { role: 'assistant', content: first.text }, { role: 'user', content: 'More' }], maxTokens: 50 }, 12288)
  same('the second is only what is new', [sent[1].body?.input, sent[1].body?.previous_response_id], ['More', 'r1'])
  await askProgram({ ...studio, holds: 8192 }, { messages: [messages[0], { role: 'user', content: 'A' }, { role: 'assistant', content: 'B' }, { role: 'user', content: 'C' }], maxTokens: 50 }, 8192)
  same('a talk it never had goes in as one text, at the size it was loaded with', [sent[2].body?.input, 'previous_response_id' in sent[2].body!, 'context_length' in sent[2].body!], ['Me: A\n\nYou: B\n\nMe: C', false, false])
  pretend({ 1234: () => streamed(event({ type: 'error', error: { message: 'context too long' } })) })
  check('its errors', String(await wrongWith(askProgram(studio, { messages, maxTokens: 50 }, 12288))).includes('context too long'))

  const data = (value: object) => `data: ${JSON.stringify(value)}\n\n`
  const answers = `${data({ choices: [], prompt_progress: { total: 100, processed: 40 } })}${pieces.map((content) => data({ choices: [{ delta: { content } }] })).join('')}${data({ choices: [{ delta: {} }], timings: { prompt_n: 900, prompt_per_second: 140, predicted_per_second: 15 } })}data: [DONE]\n\n`
  pretend({ 8080: () => streamed(answers) })
  same('llama.cpp', (await askProgram(model(LLAMACPP, 'llamacpp'), { messages, maxTokens: 50, grammar: 'root ::= "x"' }, 8192)).text, HELLO)
  same('it takes the grammar', sent[0].body?.grammar, 'root ::= "x"')
  pretend({ 8000: (_, body) => (body && 'chat_template_kwargs' in body ? json({ error: { message: 'unknown field' } }, 400) : streamed(answers)) })
  same('a server that knows no extras is asked again without', [(await askProgram(model({ key: 'other', name: 'localhost:8000', baseUrl: 'http://127.0.0.1:8000' }, 'openai'), { messages, maxTokens: 50 }, 8192)).text, sent.length], [HELLO, 2])

  const round = '3920 / 100 = '
  check('an answer that goes round is noticed, and a list, a table or an indent is not', inCircles(`So ${round.repeat(9)}`) && inCircles(`${'Let me check the rounding again.\n'.repeat(8)}`) && ![round.repeat(4), 'def a():\n' + ' '.repeat(120), `| --- ${'| --- '.repeat(30)}`, 'x = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]', '='.repeat(200), DESK].some(inCircles))
  let told = 0
  pretend({ 8080: () => streamed(Array.from({ length: 400 }, () => data({ choices: [{ delta: { content: round } }] })).join('')) })
  const loop = await askProgram(model(LLAMACPP, 'llamacpp'), { messages, maxTokens: 900, onText: () => (told += 1) }, 8192)
  check('and ended there, with what it has', told < 12 && loop.text.startsWith('3920'), told)
  const stopped = new AbortController()
  // One word, and then nothing for as long as anybody listens.
  pretend({
    8080: (_, __, init) =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(data({ choices: [{ delta: { content: 'Hal' } }] })))
            init.signal?.addEventListener('abort', () => controller.error(new DOMException('Aborted', 'AbortError')))
          },
        }),
      ),
  })
  const cut = wrongWith(askLocal({ problem: 'x', files: {}, messages: [{ role: 'user', content: 'Hi' }] }, model(LLAMACPP, 'llamacpp'), () => setTimeout(() => stopped.abort(), 5), stopped.signal))
  const late = new Promise((resolve) => setTimeout(() => resolve('still going'), 2_000))
  check('Stop ends an answer that is already streaming', ((await Promise.race([cut, late])) as Error).name === 'AbortError', String(await Promise.race([cut, late])))
  pretend({ 11434: refuses })
  check('turned away while asking', String(await wrongWith(askLocal({ problem: 'x', files: {}, messages: [{ role: 'user', content: 'Hi' }] }, model(OLLAMA, 'ollama')))).includes('turns this site away'))
  pretend({})
  check('switched off while asking', String(await wrongWith(askLocal({ problem: 'x', files: {}, messages: [{ role: 'user', content: 'Hi' }] }, model(OLLAMA, 'ollama')))).includes('Is it running?'))
  pretend({ 8080: () => new Response(new ReadableStream({ start: (controller) => (controller.enqueue(new TextEncoder().encode(data({ choices: [{ delta: { content: 'Hal' } }] }))), controller.error(new TypeError('network error'))) })) })
  check('gone in the middle of an answer', String(await wrongWith(askLocal({ problem: 'x', files: {}, messages: [{ role: 'user', content: 'Hi' }] }, model(LLAMACPP, 'llamacpp')))).includes('in the middle'))
}
globalThis.fetch = realFetch

{
  // One card, one answer at a time.
  const order: string[] = []
  let finish = () => {}
  const first = inTurn(() => new Promise<void>((resolve) => (finish = resolve)).then(() => void order.push('first')))
  const leaver = new AbortController()
  const second = inTurn(async () => void order.push('second'), leaver.signal).catch((error: Error) => void order.push(error.name))
  const third = inTurn(async () => void order.push('third'))
  leaver.abort()
  await second
  finish()
  await Promise.all([first, third])
  same('who waits for the model can leave at once, and the others keep their turn', order, ['AbortError', 'first', 'third'])
}

for (const model of TAB_MODELS) {
  for (const { weights, library } of [model.half, model.full]) {
    check(`${model.name} is fetched at one commit`, /^https:\/\/huggingface\.co\/mlc-ai\/[\w.-]+\/resolve\/[0-9a-f]{40}\/$/.test(weights) && /^https:\/\/raw\.githubusercontent\.com\/mlc-ai\/[\w-]+\/[0-9a-f]{40}\//.test(library), { weights, library })
  }
  check(`${model.name} says what it takes`, model.size > 5e8 && model.memory > model.size)
}

console.log(failed ? `\n${failed} of ${checks} checks failed` : `local models: ${checks} checks pass`)
process.exit(failed ? 1 : 0)
