/** Reads test output well enough to say whether an edit helped. */

export interface Outcome {
  /** One line: "1 failed, 2 passed". */
  summary: string
  passed: boolean
  /** Names of the tests that fail, and of the test files that do not even load. */
  failed: string[]
  /** What fails and how, to tell one failure from another. */
  how: string
  output: string
  /** From `pytest --calls`, about the first test that failed: its name, what it called with arguments and results, and the functions behind that by file. */
  calls: { test: string; story: string; ran: Map<string, string[]> } | null
  /** The first failure, when it is an error and not an assert: which one, the function that raised it, and the lines about it. */
  raised: { path: string; name: string; error: string; text: string } | null
}

const CALLS = /^=+ calls in (\S+) =+\n([\s\S]*?)\n\n(?==)/m
const THROUGH = /^ {2}(\S+\.py) +(\S.*)$/gm

/** The result of a command the way the tool loop writes it down. */
export function outcomeOf(result: string): Outcome {
  const code = Number(/^exit code (\d+)/.exec(result)?.[1] ?? 1)
  const all = result.replace(/^exit code \d+\n/, '')
  const calls = CALLS.exec(all)
  const output = all.replace(CALLS, '')
  const summary = [...output.matchAll(/(\d+ (?:passed|failed|errors?|deselected)[^\n]*?)(?:,? in [\d.]+ ?s\b|\s*=*\s*$)/gm)].at(-1)?.[1]
  // A tail like ", 8 deselected" says nothing about the edit.
  const short = summary?.replace(/,? ?\d+ (?:deselected|warnings?)/g, '').trim()
  return {
    summary: short || (code === 5 ? 'no tests ran' : 'the tests did not start'),
    passed: code === 0,
    failed: [...new Set([...output.matchAll(/^(?:FAILED|ERROR|_+ ERROR collecting) (?:tests\/)?(\S+)/gm)].map((match) => match[1]))],
    how: (output.match(/^E\s+\S.*$/gm) ?? []).join('\n') || output.trim().slice(-600),
    output,
    calls: calls && {
      test: calls[1],
      story: calls[2],
      ran: new Map([...(calls[2].split('\n\nit went through\n')[1] ?? '').matchAll(THROUGH)].map(([, path, names]) => [path, names.split(', ')])),
    },
    raised: raisedIn(output),
  }
}

function raisedIn(output: string): Outcome['raised'] {
  const said = /^E +(\w+)(?=:|$).*(?:\nE .*)*/m.exec(output)
  const frame = said && [...output.slice(0, said.index).matchAll(/^(\S+\.py):\d+: in (\S+)$/gm)].at(-1)
  return said && frame && said[1] !== 'assert' ? { path: frame[1], name: frame[2], error: said[1], text: output.slice(frame.index, said.index + said[0].length) } : null
}

/** Something the code asks for is not there yet, so another error after it means one part more is. */
export const MISSING = /\b(?:ImportError|ModuleNotFoundError|AttributeError|NameError|NotImplementedError|TypeError)\b/

/** Python's own complaints about code that is wrong, whatever it was meant to do. */
const PYTHON = /^(?:Type|Name|UnboundLocal|Attribute|Import|ModuleNotFound|Key|Index|Lookup|Value|Syntax|Indentation|ZeroDivision|Recursion|Unicode\w*)Error$/
/** The ones that may only mean that the next part is still to be written. */
const NEXT = /^(?:Name|Attribute|Import|ModuleNotFound)Error$/

export type Effect = 'passes' | 'better' | 'other' | 'same' | 'worse' | 'crashes'

/**
 * What an edit did to the tests. `edit` is the function that was written, and
 * whether there was nothing or only a stub before it.
 */
export function effectOf(before: Outcome, after: Outcome, edit?: { path: string; place: string; fresh: boolean }): Effect {
  if (after.passed) return 'passes'
  // A test that fails now and was in a file that did not load is no new failure.
  const broke = after.failed.filter((test) => !before.failed.includes(test) && !before.failed.includes(test.split('::')[0]))
  if (after.failed.length && after.failed.length < before.failed.length && !broke.length) return 'better'
  const { raised } = after
  // A new error is only news if it is not one the edit brought along.
  const own = edit && raised?.path === edit.path && raised.name === edit.place.split('.').at(-1)
  if (own && PYTHON.test(raised.error) && !(edit.fresh && NEXT.test(raised.error))) return 'crashes'
  if (broke.length || (before.failed.length > 0 && !after.failed.length)) return 'worse'
  if (after.how === before.how) return 'same'
  const odd = raised && !own && PYTHON.test(raised.error)
  // What was missing is there and the next part is not. But a call that no longer fits is not a part that is missing.
  if (MISSING.test(before.how)) return odd && edit && !edit.fresh && !NEXT.test(raised.error) ? 'worse' : 'better'
  return odd ? 'worse' : 'other'
}
