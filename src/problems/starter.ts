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

/** `    # ---- level 2 ----------------------------------------------------` */
const BAND = /^[ \t]*#[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$/i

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
 * The starter as it should look to someone working on `level`, with every
 * later band removed. An unbanded starter comes back untouched, which is what
 * the twenty two single stage problems want.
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
 * The API a single stage problem asks for, which is also the list its worked
 * example has to demonstrate. Dunders and underscore helpers are not part of
 * the contract, so they are left out.
 */
export function publicMethods(source: string): string[] {
  const names: string[] = []
  for (const line of lines(source)) {
    const match = /^\s*def\s+([A-Za-z_]\w*)/.exec(line)
    if (match && !match[1].startsWith('_')) names.push(match[1])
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
    const match = /^\s*def\s+([A-Za-z_]\w*)/.exec(line)
    if (match && !match[1].startsWith('__')) names.push(match[1])
  }
  return names
}

/**
 * The stubs to append when someone's draft predates a level they have since
 * unlocked, or is empty of it because they cleared the level in another tab.
 *
 * Presence is judged on `def name`, not on the name anywhere in the file,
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
    if (names.every((name) => new RegExp(`def\\s+${name}\\s*\\(`).test(code))) continue
    missing.push({ level: next, text: starterAtLevel(source, next).replace(/\n+$/, '') })
  }
  return missing
}

/** The bands to append, as one block ready to drop at the end of the class. */
export function pendingStubs(source: string, level: number, code: string): string {
  const missing = pendingBands(source, level, code)
  return missing.length === 0 ? '' : missing.map((band) => band.text).join('\n\n') + '\n'
}
