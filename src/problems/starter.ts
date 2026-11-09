/**
 * Splitting a tiered problem's starter into the part each level is allowed to see.
 *
 * A tiered starter holds the whole public API in one file, banded by
 * `# ---- level N ----` comments, and that one file is the single source of
 * truth for three readers: the editor scaffold, the level gate in the UI, and
 * `scripts/record_calls.py`, which wraps every method the file names so a
 * sample case can be shown as real calls and return values.
 *
 * Keeping one file rather than one per level is what makes those three agree.
 * The alternative, a stub list authored next to each `LevelSpec`, drifts from
 * the signature the judge actually calls the moment either side is edited.
 */

/**
 * `    # ---- level 2 ----------------------------------------------------`, or
 * the same marker as a `//` comment in a JavaScript starter.
 */
const BAND = /^[ \t]*(?:#|\/\/)[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$/i

/** Words that open a JavaScript block the way a method header does. */
const JS_KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'constructor'])

/**
 * The name a starter line declares, or nothing.
 *
 * Python: `def name(`. JavaScript: `function name(` at any depth, or a method
 * header `name(args) {` inside a class body. LeetCode's JavaScript stubs
 * count too: `var name = function(` and `Name.prototype.method = function(`.
 * Filtering out private helpers and dunders is left to the caller.
 */
export function declaredName(line: string): string | undefined {
  const python = /^\s*def\s+([A-Za-z_]\w*)/.exec(line)
  if (python) return python[1]
  const fn = /^\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/.exec(line)
  if (fn) return fn[1]
  const assigned =
    /^\s*(?:(?:var|let|const)\s+|[A-Za-z_$][\w$]*\.prototype\.)([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b/.exec(line)
  if (assigned) return assigned[1]
  const method = /^\s+(?:static\s+)?(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/.exec(line)
  if (method && !JS_KEYWORDS.has(method[1])) return method[1]
  return undefined
}

/** Whether `code` declares `name`, in either language. */
function declares(code: string, name: string): boolean {
  return lines(code).some((line) => declaredName(line) === name)
}

interface Band {
  /** 1 for everything above the first marker: the class header and `__init__`. */
  level: number
  /** The marker line itself, absent on the leading band. */
  marker?: string
  lines: string[]
}

/**
 * `?raw` hands back whatever is on disk, and `core.autocrlf` means that is
 * CRLF on Windows checkouts and LF everywhere else. Normalising here keeps a
 * stray carriage return out of the marker lines the editor then shows.
 */
function lines(source: string): string[] {
  return source.replace(/\r\n?/g, '\n').split('\n')
}

function bands(source: string): Band[] {
  const found: Band[] = [{ level: 1, lines: [] }]
  for (const line of lines(source)) {
    const match = BAND.exec(line)
    if (match) {
      found.push({ level: Number(match[1]), marker: line, lines: [] })
    } else {
      found[found.length - 1].lines.push(line)
    }
  }
  return found
}

function render(chosen: Band[]): string {
  const parts: string[] = []
  for (const band of chosen) {
    const body = band.lines.join('\n')
    if (band.marker === undefined) {
      parts.push(body.replace(/\s+$/, ''))
      continue
    }
    parts.push(band.marker + '\n' + body.replace(/\s+$/, ''))
  }
  return parts.filter((part) => part.length > 0).join('\n\n') + '\n'
}

/** True when this starter bands its methods by level at all. */
export function isBanded(source: string): boolean {
  return lines(source).some((line) => BAND.test(line))
}

/**
 * A short digest of a scaffold, stored beside a draft so a later visit can
 * tell whether the starter has been rewritten underneath it.
 *
 * A draft is a bare string and it outlives the file it was seeded from. When
 * a starter is edited, every draft taken from the old one keeps handing that
 * old scaffold back, forever and silently, because a draft always wins over
 * the starter. Recording what it was seeded from is what makes that visible.
 *
 * FNV-1a. It only ever answers "is this the same text as before", so the
 * weakness of a 32 bit hash costs nothing here. Line endings are normalised
 * first, since `?raw` yields CRLF on a Windows checkout and LF elsewhere and
 * the same scaffold must not fingerprint two ways.
 */
export function fingerprint(source: string): string {
  let hash = 0x811c9dc5
  for (const line of lines(source)) {
    for (let index = 0; index < line.length; index += 1) {
      hash = Math.imul(hash ^ line.charCodeAt(index), 0x01000193)
    }
    hash = Math.imul(hash ^ 10, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

/**
 * The starter as it should look to someone working on `level`, with every
 * later band removed. An unbanded starter comes back untouched, which is what
 * the twenty two single-stage problems want.
 */
export function starterUpTo(source: string, level: number): string {
  if (!isBanded(source)) return source
  return render(bands(source).filter((band) => band.level <= level))
}

/** Just one band, used to hand over the stubs a freshly unlocked level adds. */
export function starterAtLevel(source: string, level: number): string {
  if (!isBanded(source)) return ''
  const chosen = bands(source).filter((band) => band.marker !== undefined && band.level === level)
  return chosen.length === 0 ? '' : render(chosen)
}

/**
 * Every public method the starter declares, in file order.
 *
 * The API a single-stage problem asks for, which is also the list its worked
 * example has to demonstrate. Dunders and underscore helpers are not part of
 * the contract, so they are left out.
 */
export function publicMethods(source: string): string[] {
  const names: string[] = []
  for (const line of lines(source)) {
    const name = declaredName(line)
    if (name && !name.startsWith('_')) names.push(name)
  }
  return names
}

/**
 * The methods a solver on `level` is being asked to write.
 *
 * A tiered starter answers with just that level's band. An unbanded one has
 * one level and the whole class belongs to it.
 */
export function methodsRequiredAt(source: string, level: number): string[] {
  return isBanded(source) ? methodsAtLevel(source, level) : publicMethods(source)
}

/** Every method name a band introduces, in file order. */
export function methodsAtLevel(source: string, level: number): string[] {
  const names: string[] = []
  for (const line of lines(starterAtLevel(source, level))) {
    const name = declaredName(line)
    if (name && !name.startsWith('__')) names.push(name)
  }
  return names
}

/**
 * A saved draft with the bands above `level` taken back out of it.
 *
 * A draft outlives the progress that produced it. It is written on every
 * keystroke, it is read back ahead of the scaffold on every visit, and
 * `src/lib/sync.ts` restores it from the account, so a draft that once held
 * level 4 keeps handing back level 4's signatures however little of the
 * problem is cleared now. Gating what the editor is *seeded* with is not
 * enough on its own; the draft has to be gated on the way in too.
 *
 * Only untouched scaffolding is removed. A band is dropped when its lines are
 * still the ones `starterAtLevel` renders, so anything the solver typed inside
 * a band survives, even a band that is locked today.
 */
export function trimDraftTo(source: string, level: number, draft: string): string {
  if (!isBanded(source)) return draft

  let kept = lines(draft)
  for (const band of bands(source)) {
    if (band.marker === undefined || band.level <= level) continue
    const wanted = lines(starterAtLevel(source, band.level))
      .map((line) => line.replace(/\s+$/, ''))
      .filter((line) => line.length > 0)
    if (wanted.length === 0) continue

    const span = locate(kept, wanted)
    if (!span) continue
    // A band cut from between two others leaves the blank line on each side
    // of it. One is the gap the scaffold has there; the other goes too.
    const blank = (at: number) => at >= 0 && at < kept.length && kept[at].trim() === ''
    const to = blank(span.from - 1) && blank(span.to + 1) ? span.to + 1 : span.to
    kept = [...kept.slice(0, span.from), ...kept.slice(to + 1)]
  }
  return kept.join('\n').replace(/\n{3,}$/, '\n\n')
}

/**
 * Where `wanted` sits in `haystack`, as a line span, or nothing.
 *
 * Blank lines are skipped on both sides, so a draft that gained or lost a
 * blank line between two stubs still matches. Any other line inside the span
 * means the band has been edited, and an edited band is never removed.
 */
function locate(
  haystack: string[],
  wanted: string[],
): { from: number; to: number } | undefined {
  for (let start = 0; start < haystack.length; start += 1) {
    if (haystack[start].replace(/\s+$/, '') !== wanted[0]) continue
    let index = 1
    let at = start + 1
    while (at < haystack.length && index < wanted.length) {
      const line = haystack[at].replace(/\s+$/, '')
      if (line.length === 0) {
        at += 1
        continue
      }
      if (line !== wanted[index]) break
      index += 1
      at += 1
    }
    if (index === wanted.length) return { from: start, to: at - 1 }
  }
  return undefined
}

/**
 * The stubs to append when someone's draft predates a level they have since
 * unlocked, or is empty of it because they cleared the level in another tab.
 *
 * Presence is judged on a declaration (`def name`, `function name`, or a
 * method header), not on the name anywhere in the file,
 * because a solver who has already written `find_files` will very often have
 * mentioned it in a comment or called it from somewhere else first.
 */
export function pendingBands(
  source: string,
  level: number,
  code: string,
): { level: number; text: string }[] {
  const missing: { level: number; text: string }[] = []
  for (let next = 2; next <= level; next += 1) {
    const names = methodsAtLevel(source, next)
    if (names.length === 0) continue
    if (names.every((name) => declares(code, name))) continue
    missing.push({ level: next, text: starterAtLevel(source, next).replace(/\n+$/, '') })
  }
  return missing
}

/** The bands to append, as one block ready to drop at the end of the class. */
export function pendingStubs(source: string, level: number, code: string): string {
  const missing = pendingBands(source, level, code)
  return missing.length === 0 ? '' : missing.map((band) => band.text).join('\n\n') + '\n'
}

/** A line that is only a comment, in either language. */
function isCommentLine(line: string): boolean {
  return /^\s*(#|\/\/|\/\*|\*)/.test(line)
}

/**
 * `code` taken back to `level`, for "go back to level N".
 *
 * Every later level leaves the file: its band marker, its methods and the
 * comments sitting directly on them. Level N's methods go back to their
 * stubs. Earlier levels, helpers, imports and the `__main__` block stay.
 */
export function rewindTo(source: string, level: number, code: string): string {
  if (!isBanded(source)) return code

  // A later band is a span, the way `starterUpTo` reads one: its marker down
  // to the next marker. Edited or not, it goes. A `__main__` block the solver
  // added under it ends the span, so their test code stays.
  let mine: string[] = []
  let dropping = false
  for (const line of lines(code)) {
    const marker = BAND.exec(line)
    if (marker) dropping = Number(marker[1]) > level
    else if (/^if\s+__name__\s*==/.test(line)) dropping = false
    if (!dropping) mine.push(line)
  }

  // A later method moved out of its band goes too, with the decorators and
  // comments sitting on it. Bottom up, so removing one copy of a name never
  // changes which copy an earlier entry points at.
  const later: { name: string; nth: number }[] = []
  for (let next = level + 1; next <= MAX_LEVEL; next += 1) later.push(...declarationsOwnedBy(source, next))
  later.sort((a, b) => b.nth - a.nth)
  for (const { name, nth } of later) {
    let from = findDeclaration(mine, name, nth)
    const to = from < 0 ? undefined : blockEnd(mine, from)
    if (to === undefined) continue
    const attached = (line: string) => (isCommentLine(line) && !BAND.test(line)) || /^\s*@/.test(line)
    while (from > 0 && attached(mine[from - 1])) from -= 1
    mine = [...mine.slice(0, from), ...mine.slice(to + 1)]
  }

  return resetLevel(source, level, mine.join('\n'))
    .code.replace(/\n[ \t]*(\n[ \t]*){3,}/g, '\n\n\n')
    .replace(/\s+$/, '\n')
}

/** No starter bands deeper than this; a bound for walking the levels. */
const MAX_LEVEL = 20

/**
 * `code` with `stubs` put where the next method belongs.
 *
 * That is the end of the file, except in a pad file whose sample runs under
 * `if __name__ == "__main__":`. There the stubs go above that block, and above
 * the band marker sitting on top of it, so the script part stays last the way
 * a pad file is laid out.
 */
export function insertStubs(code: string, stubs: string): string {
  if (!stubs) return code
  const block = stubs.replace(/\s+$/, '')
  const all = lines(code)
  let at = all.findIndex((line) => /^if\s+__name__\s*==/.test(line))
  if (at < 0) return `${code.replace(/\s+$/, '')}\n\n${block}\n`

  // Take the marker over the main block with it, past any blank lines between.
  let above = at - 1
  while (above >= 0 && all[above].trim() === '') above -= 1
  if (above >= 0 && BAND.test(all[above])) at = above

  const before = all.slice(0, at).join('\n').replace(/\s+$/, '')
  const after = all.slice(at).join('\n')
  return before ? `${before}\n\n\n${block}\n\n\n${after}` : `${block}\n\n\n${after}`
}

/**
 * The public methods a level owns, the head of the file included for level 1.
 *
 * `methodsAtLevel` skips the head because it answers "what did this level
 * add", and the head is there from the start. Resetting level 1 has to reach
 * the methods declared up there too, or a class whose level 1 sits above the
 * first marker would have nothing to reset.
 *
 * Each comes with which declaration of that name it is, counting from the top
 * of the file, because one starter can hold several classes that all declare
 * `allow` or `next`, and only the right one may be touched.
 */
function declarationsOwnedBy(source: string, level: number): { name: string; nth: number }[] {
  const owned: { name: string; nth: number }[] = []
  const seen = new Map<string, number>()
  let current = 1
  for (const line of lines(source)) {
    const marker = BAND.exec(line)
    if (marker) {
      current = Number(marker[1])
      continue
    }
    const name = declaredName(line)
    if (!name || name.startsWith('__')) continue
    const nth = seen.get(name) ?? 0
    seen.set(name, nth + 1)
    if (current === level) owned.push({ name, nth })
  }
  return owned
}

/** The method names a per-level reset would put back, once each, for the menu. */
export function resettableNames(source: string, level: number): string[] {
  if (!isBanded(source)) return []
  return [...new Set(declarationsOwnedBy(source, level).map((entry) => entry.name))]
}

/** The line index of the `nth` declaration of `name`, or -1. */
function findDeclaration(all: string[], name: string, nth: number): number {
  let count = 0
  for (let index = 0; index < all.length; index += 1) {
    if (declaredName(all[index]) !== name) continue
    if (count === nth) return index
    count += 1
  }
  return -1
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length
}

/** A JavaScript line with its strings and comments blanked, so braces in them do not count. */
function codeOnly(line: string): string {
  return line
    .replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""')
    .replace(/\/\*.*?\*\//g, '')
    .replace(/\/\/.*$/, '')
}

/**
 * The index of the last line of the declaration that starts at `from`, or
 * nothing when its end cannot be told.
 *
 * Python runs past a signature split over several lines, then to the last line
 * indented deeper than the `def`. A comment sitting shallower does not end it,
 * since Python ignores a comment's indentation, but it is not taken in either
 * unless deeper code follows it. That keeps the next band marker where it is.
 * JavaScript runs to the brace that closes the first one opened.
 */
function blockEnd(all: string[], from: number): number | undefined {
  const head = all[from]
  if (/^\s*def\s/.test(head)) {
    const indent = indentOf(head)
    const parens = (line: string) => (line.match(/\(/g)?.length ?? 0) - (line.match(/\)/g)?.length ?? 0)
    let at = from
    let depth = parens(head)
    while (depth > 0 && at + 1 < all.length) {
      at += 1
      depth += parens(all[at])
    }
    let to = at
    for (let next = at + 1; next < all.length; next += 1) {
      const text = all[next].trim()
      if (text.length === 0) continue
      if (indentOf(all[next]) > indent) {
        to = next
        continue
      }
      if (text.startsWith('#')) continue
      break
    }
    return to
  }

  let depth = 0
  for (let at = from; at < all.length; at += 1) {
    for (const ch of codeOnly(all[at])) {
      if (ch === '{') depth += 1
      else if (ch === '}') {
        depth -= 1
        if (depth === 0) return at
      }
    }
  }
  return undefined
}

/** Move a line by `shift` columns, leaving blank lines alone. */
function shiftLine(line: string, shift: number): string {
  if (shift === 0 || line.trim().length === 0) return line
  if (shift > 0) return ' '.repeat(shift) + line
  return line.startsWith(' '.repeat(-shift)) ? line.slice(-shift) : line.trimStart()
}

/**
 * `code` with every method `level` owns put back to its starter stub.
 *
 * Only those methods change. The other levels' methods, helpers, imports and
 * the `__main__` block all stay as typed. A method the buffer no longer
 * declares is skipped and left out of `reset`; putting a missing signature
 * back is what the "Add level N stubs" button is for.
 */
export function resetLevel(
  source: string,
  level: number,
  code: string,
): { code: string; reset: string[] } {
  if (!isBanded(source)) return { code, reset: [] }
  const stubs = lines(source)
  let mine = lines(code)
  const reset: string[] = []

  for (const { name, nth } of declarationsOwnedBy(source, level)) {
    const from = findDeclaration(stubs, name, nth)
    const to = from < 0 ? undefined : blockEnd(stubs, from)
    const at = findDeclaration(mine, name, nth)
    const end = at < 0 ? undefined : blockEnd(mine, at)
    if (to === undefined || end === undefined) continue

    const shift = indentOf(mine[at]) - indentOf(stubs[from])
    const stub = stubs.slice(from, to + 1).map((line) => shiftLine(line, shift))
    mine = [...mine.slice(0, at), ...stub, ...mine.slice(end + 1)]
    reset.push(name)
  }
  return { code: mine.join('\n'), reset }
}
