/**
 * Puts one function, method or class a model wrote into the file it belongs to.
 *
 * A small model writes one good function far more often than one good file. So
 * it names the place, writes that and nothing else, and the rest happens here:
 * the old version is found by name and swapped, decorators it forgot are kept,
 * and names it uses are imported from the module that has them.
 */
import { applyEdits, findBlock } from '../../rook/edits'

/** One top level statement of a piece of Python, with the lines it covers. */
export interface Part {
  kind: 'import' | 'def' | 'class' | 'set' | 'other'
  name: string
  text: string
}

/** A line that stands in for code the model did not feel like writing again. */
const LEFT_OUT = /^\s*#.*(\.\.\.|existing (code|methods|implementation)|rest of (the|this)|unchanged|same as before|remains? the same)|^\s*\.\.\.\s*#/im

const HEAD = /^(?:async\s+def|def|class)\s+(\w+)/
const SET = /^([A-Za-z_]\w*)\s*(?::[^=]+)?=(?!=)/
const FIELD = /^([A-Za-z_]\w*)\s*:\s*\S/

/** How many brackets a line leaves open, not counting those in strings and comments. */
function opens(line: string): number {
  const code = line.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '').replace(/#.*$/, '')
  return (code.match(/[([{]/g) ?? []).length - (code.match(/[)\]}]/g) ?? []).length
}

export function dedent(code: string): string {
  const lines = code.replace(/\t/g, '    ').replace(/^(?:[ \t]*\n)+|\s+$/g, '').split('\n')
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length))
  return Number.isFinite(indent) && indent > 0 ? lines.map((line) => line.slice(indent)).join('\n') : lines.join('\n')
}

/** Splits code into its statements at the left margin. */
export function partsIn(code: string): Part[] {
  const lines = dedent(code).split('\n')
  const parts: Part[] = []
  let at = 0
  while (at < lines.length) {
    if (!lines[at].trim()) {
      at += 1
      continue
    }
    const from = at
    // Comments and decorators belong to what follows them.
    while (at < lines.length && /^[@#]/.test(lines[at])) {
      let depth = opens(lines[at])
      while (depth > 0 && at + 1 < lines.length) depth += opens(lines[(at += 1)])
      at += 1
    }
    const line = lines[at] ?? ''
    const quote = /^[rbu]?("""|''')/i.exec(line)?.[1]
    if (quote && !line.slice(line.indexOf(quote) + 3).includes(quote)) {
      at += 1
      while (at < lines.length && !lines[at].includes(quote)) at += 1
      at += 1
    } else {
      let depth = opens(line)
      at += 1
      // On to the next line at the margin that is not closing a bracket.
      while (at < lines.length && (depth > 0 || !lines[at].trim() || /^[\s)\]}]/.test(lines[at]))) {
        depth += opens(lines[at])
        at += 1
      }
    }
    const def = HEAD.exec(line)
    const set = SET.exec(line)
    parts.push({
      kind: /^(from\s+\S+\s+import|import)\b/.test(line) ? 'import' : def ? (line.startsWith('class') ? 'class' : 'def') : set ? 'set' : 'other',
      name: def?.[1] ?? set?.[1] ?? '',
      text: lines.slice(from, at).join('\n').trimEnd(),
    })
  }
  return parts
}

/** What stands inside a class, without its head line. */
function membersOf(text: string): Part[] {
  const lines = text.split('\n')
  let head = lines.findIndex((line) => line.startsWith('class'))
  let depth = opens(lines[head])
  while (depth > 0 && head + 1 < lines.length) depth += opens(lines[(head += 1)])
  const body = lines.slice(head + 1).join('\n')
  return body.trim() ? partsIn(body) : []
}

/** Every top level name of a file with the names of the methods inside its classes. */
export function namesIn(source: string): Map<string, string[]> {
  const names = new Map<string, string[]>()
  for (const part of partsIn(source)) {
    if (part.kind === 'def') names.set(part.name, [])
    if (part.kind === 'class') names.set(part.name, membersOf(part.text).filter((member) => member.kind === 'def').map((member) => member.name))
  }
  return names
}

/** Whether another module can import a name from this one. */
export function offers(source: string, name: string): boolean {
  return partsIn(source).some((part) => part.name === name || (part.kind === 'import' && new RegExp(`\\bimport\\b[\\s\\S]*\\b${name}\\b`).test(part.text)))
}

/** The lines of one function, method or class, or nothing when the file does not have it. */
export function sourceOf(source: string, place: string): string {
  const lines = source.split('\n')
  const found = place ? findBlock(lines, place) : null
  return found ? lines.slice(found.start, found.end).join('\n') : ''
}

/** A place in full. Asked for `lend`, a file with one class that has it means `Desk.lend`. */
export function placeIn(source: string, place: string): string {
  const names = namesIn(source)
  if (!place || place.includes('.') || names.has(place)) return place
  const owners = [...names].filter(([, methods]) => methods.includes(place))
  return owners.length === 1 ? `${owners[0][0]}.${place}` : place
}

/** A class longer than this is changed one method at a time. Writing all of it again takes the whole answer. */
const LONG_CLASS = 30

/** Every place in a file an edit can name: functions, classes, and methods as Class.method. */
export function placesIn(source: string): string[] {
  const names = namesIn(source)
  return partsIn(source).flatMap((part) => {
    if (part.kind !== 'def' && part.kind !== 'class') return []
    const methods = [...new Set(names.get(part.name))].map((method) => `${part.name}.${method}`)
    return methods.length && part.text.split('\n').length > LONG_CLASS ? methods : [part.name, ...methods]
  })
}

/** Replaces one assignment at a given indent, or puts it where the others are. */
function assign(source: string, name: string, text: string, within?: string): string {
  const lines = source.split('\n')
  const block = within ? findBlock(lines, within) : { start: 0, end: lines.length, indent: -4 }
  if (!block) return source
  const indent = ' '.repeat(block.indent + 4)
  const written = text.split('\n').map((line) => (line.trim() ? indent + line : line))
  const isField = (line: string) => line.startsWith(indent) && (SET.test(line.slice(indent.length)) || FIELD.test(line.slice(indent.length)))
  let last = -1
  for (let at = block.start; at < block.end; at += 1) {
    if (!isField(lines[at])) continue
    let end = at
    let depth = opens(lines[at])
    while (depth > 0 && end + 1 < block.end) depth += opens(lines[(end += 1)])
    if (new RegExp(`^${name}\\b`).test(lines[at].slice(indent.length))) return [...lines.slice(0, at), ...written, ...lines.slice(end + 1)].join('\n')
    last = end
    at = end
  }
  if (last >= 0) return [...lines.slice(0, last + 1), ...written, ...lines.slice(last + 1)].join('\n')
  if (within) return source
  // The first constant of a file goes under its imports.
  const after = lines.map((line) => /^(from\s|import\s|\)$)/.test(line)).lastIndexOf(true)
  return [...lines.slice(0, after + 1), '', ...written, ...lines.slice(after + 1)].join('\n')
}

const decorators = (text: string) => /^(?:@[^\n]*\n)+/.exec(text)?.[0] ?? ''

const FIRST = /^((?:@[^\n]*\n)*(?:async\s+)?def\s+\w+\(\s*)(?:(self|cls)\b\s*(?:,\s*)?)?/

/**
 * Small models give every method a `self`, also one that is static, and then
 * look for the mistake in the calls. What the old version took first decides.
 */
function sameFirst(old: string, text: string): string {
  const [had, has] = [old, text].map((code) => FIRST.exec(code)?.[2] ?? '')
  if (had === has || !FIRST.test(old) || !FIRST.test(text)) return text
  const isStatic = /^@staticmethod\b/m.test(old)
  if (isStatic && has) return new RegExp(`\\b${has}\\b`).test(text.replace(FIRST, '')) ? text : text.replace(FIRST, '$1')
  return had && !has && !/^@staticmethod\b/m.test(text) ? text.replace(FIRST, (_, head: string) => `${head}${had}${/^\s*\)/.test(text.slice(head.length)) ? '' : ', '}`) : text
}

/** Writes one function over the one that has its name, or adds it. */
function define(source: string, name: string, text: string): string {
  const lines = source.split('\n')
  const found = findBlock(lines, name)
  if (!found) return applyEdits(source, [{ kind: 'define', name, code: text }]) ?? source
  const old = dedent(lines.slice(found.start, found.end).join('\n'))
  const code = name.includes('.') ? sameFirst(old, text) : text
  // It uses the object now, so it is static no more.
  const freed = /^@staticmethod\b/m.test(old) && FIRST.exec(code)?.[2]
  const kept = decorators(code) ? '' : freed ? decorators(old).replace(/^@staticmethod\n/m, '') : decorators(old)
  return applyEdits(source, [{ kind: 'define', name, code: kept + code }]) ?? source
}

/** Names from the standard library that code like this reaches for. */
export const STANDARD: Record<string, string> = {
  Decimal: 'decimal', ROUND_HALF_UP: 'decimal', date: 'datetime', datetime: 'datetime', timedelta: 'datetime', timezone: 'datetime',
  dataclass: 'dataclasses', field: 'dataclasses', replace: 'dataclasses', defaultdict: 'collections', Counter: 'collections', deque: 'collections',
  OrderedDict: 'collections', Callable: 'typing', Iterable: 'typing', Iterator: 'typing', Any: 'typing', Path: 'pathlib', Enum: 'enum', wraps: 'functools', lru_cache: 'functools',
}
const MODULES = ['json', 'math', 're', 'csv', 'hashlib', 'heapq', 'bisect', 'itertools', 'time', 'os', 'base64']

/** Code without its strings and comments. What stands in the braces of an f-string is code and stays. */
const bare = (code: string) =>
  code
    .replace(/("""|''')[\s\S]*?\1/g, '""')
    .replace(/\b([a-z]{0,2})(["'])((?:\\.|(?!\2).)*)\2|(["'])(?:\\.|(?!\4).)*\4/gi, (_, prefix = '', __, inside = '') =>
      /f/i.test(prefix) ? `(${[...inside.replace(/\{\{|\}\}/g, '').matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]).join(') + (')})` : '""',
    )
    .replace(/#.*$/gm, '')

/** The names a piece of code binds itself: parameters, variables and loops. They need no import. */
function boundIn(code: string): Set<string> {
  const names = new Set([...code.matchAll(/\b(?:as|def|class)\s+(\w+)|(\w+)\s*:=/g)].map((match) => match[1] ?? match[2]))
  const heads = [...code.matchAll(/\bdef\s+\w+\s*\(([\s\S]*?)\)\s*(?:->[^:]*)?:/g), ...code.matchAll(/\blambda\b([^:]*):/g)]
  // A comma inside dict[str, int] does not start the next parameter.
  for (const [, head] of heads) for (const part of head.replace(/\[[^\]]*\]/g, '').split(',')) names.add(/^\s*\*{0,2}(\w+)/.exec(part)?.[1] ?? '')
  const targets = [...code.matchAll(/^\s*([\w\s,()*]+?)\s*(?::[^=\n]+)?=(?!=)/gm), ...code.matchAll(/\bfor\s+([\w\s,()]+?)\s+in\b/g)]
  for (const [, target] of targets) for (const name of target.match(/\w+/g) ?? []) names.add(name)
  return names
}

/** The file with an import for every name the new code uses and the file does not have. */
export function withImports(path: string, source: string, code: string, project: Map<string, string>): string {
  const parts = partsIn(source)
  const here = new Set(parts.filter((part) => part.kind !== 'import').map((part) => part.name))
  const imported = new Set(parts.filter((part) => part.kind === 'import').flatMap((part) => part.text.replace(/^from\s+\S+\s+import/, '').match(/\w+/g) ?? []))
  const used = bare(code)
  const own = boundIn(used)
  let text = source
  const add = (from: string, name: string) => {
    text = applyEdits(text, [{ kind: 'imports', from, names: [name] }]) ?? text
  }
  // Not after a dot: that is an attribute of something else.
  for (const name of new Set([...used.matchAll(/(?<![.\w])([A-Za-z_]\w*)/g)].map((match) => match[1]))) {
    if (here.has(name) || imported.has(name) || own.has(name)) continue
    const home = project.get(name)
    if (home && home !== path) add(home.replace(/\.py$/, '').replace(/\//g, '.'), name)
    else if (!home && STANDARD[name]) add(STANDARD[name], name)
    else if (!home && MODULES.includes(name) && new RegExp(`(?<![.\\w])${name}\\.`).test(used)) add('', name)
  }
  return text
}

/**
 * The file with the edit in it, or why that cannot be done, in words the model
 * can act on. `place` is what the model said it is writing, if it said so.
 */
export function splice(path: string, source: string | undefined, code: string, place = '', project = new Map<string, string>()): { text: string } | { why: string } {
  if (LEFT_OUT.test(code)) return { why: 'Part of the code is left out. Write every line of the function you change.' }
  const parts = partsIn(code)
  if (!path.endsWith('.py') || !source?.trim()) {
    const whole = `${dedent(code)}\n`
    return { text: path.endsWith('.py') ? withImports(path, whole, whole, project) : whole }
  }
  const known = namesIn(source)
  let text = source
  const written: string[] = []
  for (const part of parts) {
    if (part.kind === 'def') {
      const [first, method] = place.split('.')
      const owners = [...known].filter(([, methods]) => methods.includes(part.name)).map(([name]) => name)
      const classes = [...known].filter(([, methods]) => methods.length).map(([name]) => name)
      const inside = /^(?:async\s+)?def\s+\w+\(\s*(self|cls)\b/m.test(part.text) || (!known.has(part.name) && owners.length > 0)
      const owner =
        method && known.has(first) ? first : !inside || !classes.length || (known.has(part.name) && !method) ? '' : owners.length === 1 ? owners[0] : !owners.length && classes.length === 1 ? classes[0] : null
      if (owner === null) return { why: `Say which class ${part.name} is in: EDIT ${path} ClassName.${part.name}` }
      text = define(text, owner ? `${owner}.${part.name}` : part.name, part.text)
      written.push(part.text)
    } else if (part.kind === 'class') {
      if (!findBlock(text.split('\n'), part.name)) {
        text = define(text, part.name, part.text)
      } else {
        // The class is there already: only the members that were written change.
        const members = membersOf(part.text)
        for (const member of members) {
          if (member.kind === 'def') text = define(text, `${part.name}.${member.name}`, member.text)
          else if (member.kind === 'set') text = assign(text, member.name, member.text, part.name)
          else if (FIELD.test(member.text)) text = assign(text, FIELD.exec(member.text)![1], member.text, part.name)
        }
      }
      written.push(part.text)
    } else if (part.kind === 'set') {
      // A loose line from inside a function would end up at the top of the file.
      const there = partsIn(source).some((entry) => entry.kind === 'set' && entry.name === part.name)
      if (!there && !/^[A-Z][A-Z0-9_]*$/.test(part.name)) return { why: 'That is a line and not a function. Write the whole function it is in, from its def to its end.' }
      text = assign(text, part.name, part.text)
      written.push(part.text)
    }
  }
  if (!written.length) return { why: 'There is no function or class in that code. Write the whole function that changes, from its def to its end.' }
  return { text: withImports(path, text, written.join('\n\n'), project) }
}
