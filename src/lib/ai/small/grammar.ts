/**
 * The one action a small model may answer with, as a grammar for the engines
 * that take one and as a parser for all of them.
 *
 * With a grammar the engine cannot pick a word that leaves the form. So only a
 * file it was shown can be edited, a path is always one that exists, and a
 * code block holds the function or class it names and then closes.
 */
import type { Gap } from './context'

export type Action =
  | { kind: 'read'; path: string }
  | { kind: 'run'; command: string }
  | { kind: 'edit'; path: string; place: string; code: string }
  | { kind: 'done' }

const quoted = (text: string) => JSON.stringify(text)
const oneOf = (options: string[]) => options.join(' | ')

export interface Allowed {
  /** Files it may still ask for. */
  read: string[]
  /** Files it may change, with the places in each: "Promo.discount", "to_cents". */
  edit: { path: string; places: string[] }[]
  /** Parts that are still to be written. While there are any, nothing else is to be touched. */
  gaps?: Gap[]
}

/** How the code of one place has to begin. */
const head = (kind: Gap['kind'], name: string) => (kind === 'def' ? `marks "async "? ${quoted(`def ${name}(`)}` : kind === 'class' ? `marks ${quoted(`class ${name}`)}` : quoted(`${name} = `))

/** Without an end a small model thinks aloud until its answer is used up. Ten stops are about three sentences with code in them. */
const STOPS = 10
const upTo = (stops: number): string => (stops ? `piece ("." ${upTo(stops - 1)})?` : 'piece')

/**
 * The form of the next answer.
 *
 * No characters may be counted in it. The engine in the tab checks a quarter
 * of a million tokens against every state it could be in, and a line of "12 to
 * 400 characters" is 400 states: seconds for every word instead of nothing.
 */
export function grammarFor({ read, edit, gaps = [] }: Allowed): string {
  // An existing place, or a new one on its own or in one of the classes. Without the word in
  // front, the bare name of a method that was ruled out would pass for something new.
  const targets = gaps.length ? gaps.map(({ path, place, kind }) => `${quoted(`${path} `)} "new "? ${quoted(place)} open ${head(kind, place.split('.').at(-1)!)}`) : edit.map(({ path, places }) => {
    const classes = [...new Set(places.filter((place) => place.includes('.')).map((place) => place.split('.')[0]))]
    const known = places.map((place) => {
      const name = place.split('.').at(-1)!
      return `${quoted(place)} open ${place.includes('.') ? head('def', name) : `(${head('def', name)} | ${head('class', name)})`}`
    })
    const fresh = [...classes.map((name) => `${quoted(`new ${name}.`)} name open marks "def "`), '"new " name open marks ("def " | "class ")']
    return `${quoted(`${path} `)} (${oneOf([...known, ...fresh])})`
  })
  return [
    'root ::= "NOTE " line "\\n" action',
    `action ::= ${oneOf([...(targets.length ? ['edit'] : []), ...(read.length ? ['read'] : []), 'done'])}`,
    ...(targets.length
      ? [
          'edit ::= "EDIT " target [^\\n]* "\\n" (row "\\n")+ "```"',
          `target ::= ${oneOf(targets)}`,
          'open ::= "\\n```python\\n"',
          'marks ::= ("@" [^\\n]+ "\\n")*',
          'name ::= [A-Za-z_] [A-Za-z0-9_]+',
          'row ::= ("    " [^\\n]* | ")" [^\\n]*)?',
        ]
      : []),
    ...(read.length ? ['read ::= "READ " known', `known ::= ${oneOf(read.map(quoted))}`] : []),
    'done ::= "DONE"',
    `line ::= [^.\\n] ${upTo(STOPS)}`,
    'piece ::= [^.\\n]*',
  ].join('\n')
}

/** Reads an action the way a person would. Without a grammar models add quotes, colons and prose. */
export function parseAction(text: string): { note: string; action: Action } | null {
  const clean = text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/\r/g, '').trim()
  const found = /^[*`\s>#-]*(READ|RUN|EDIT|DONE)\b[:*`\s]*(.*)$/m.exec(clean)
  if (!found) return null
  const note = clean.slice(0, found.index).replace(/^\W*NOTE\b:?\s*/i, '').trim()
  const rest = found[2].replace(/[`*"']/g, '').trim()
  const after = clean.slice(found.index + found[0].length)
  if (found[1] === 'DONE') return { note: [note, rest, after.trim()].filter(Boolean).join('\n\n'), action: { kind: 'done' } }
  if (found[1] === 'READ') return rest ? { note, action: { kind: 'read', path: rest.split(/\s+/)[0] } } : null
  if (found[1] === 'RUN') return { note, action: { kind: 'run', command: rest || 'pytest' } }
  const block = /```[\w-]*\n([\s\S]*?)(\n?```|$)/.exec(after)
  if (!rest || !block?.[1].trim()) return null
  // Cut off in the middle: what stands after the last whole statement is not worth having.
  const code = block[2] ? block[1] : block[1].replace(/\n(?=\S)(?![\s\S]*\n\S)[\s\S]*$/, '\n')
  const [path, ...more] = rest.split(/\s+/)
  const place = (more[0]?.toLowerCase() === 'new' ? more[1] : more[0]) ?? ''
  return code.trim() ? { note, action: { kind: 'edit', path, place: place.replace(/[^\w.]/g, ''), code } } : null
}
