/**
 * The tutorial escape hatch's buffer editing helpers.
 *
 * These rewrite the solver's editor buffer, so a wrong answer here is not a
 * cosmetic bug: `isUntouchedStub` returning a wrong `true` silently destroys
 * work somebody typed. Pulled out of `src/pages/ProblemPage.tsx` so
 * `scripts/check_hatch.ts` can hold them to fixed behaviour without importing
 * a page component. Moved, not changed: every function here still does
 * exactly what it did inline.
 */
import { isBanded } from './starter'

/** `    # ---- level 2 ----------------------------------------------------` */
const LEVEL_BAND = /^[ \t]*#[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$/i

/** `?raw` yields CRLF on a Windows checkout and LF everywhere else. */
function sourceLines(source: string): string[] {
  return source.replace(/\r\n?/g, '\n').split('\n')
}

/**
 * The lines one tutorial step owns.
 *
 * `starterAtLevel` cannot answer this for step 1, because step 1 has no
 * `# ---- level 1 ----` marker: it is everything above the first marker, the
 * class header and `__init__` included. The escape hatch has to work on step 1
 * like every other step, so the head of the file is read as band 1 here.
 *
 * A source with no markers at all owns nothing, and answering with the whole
 * file would be worse than useless. That is a fix-up tutorial, whose starter is
 * a finished implementation with bugs in it: every step is about code that is
 * already there, so there is nothing for a step to introduce and nowhere for
 * the hatch to write. Reading the head of the file as band 1 is right only when
 * there is a band 2 for it to be the head of. Without this, step 1 of a fix-up
 * would answer with every method in the class and hand over the reference's
 * fixed versions, which are the answers to the later steps.
 */
export function bandLines(source: string, level: number): string[] {
  if (!isBanded(source)) return []
  const kept: string[] = []
  let current = 1
  for (const line of sourceLines(source)) {
    const match = LEVEL_BAND.exec(line)
    if (match) {
      current = Number(match[1])
      continue
    }
    if (current === level) kept.push(line)
  }
  return kept
}

export interface MethodBlock {
  name: string
  /** Index of the `def` line. */
  from: number
  /** Index of the last line indented under it. Equal to `from` for an empty body. */
  to: number
  /** Columns of indentation on the `def` line. */
  indent: number
}

/**
 * Every `def` in these lines, with the span of the body indented under it.
 *
 * Blank lines never end a block, because a method with a blank line in the
 * middle of it is ordinary. A line indented no further than the `def` does.
 */
export function methodBlocks(all: string[]): MethodBlock[] {
  const blocks: MethodBlock[] = []
  for (let index = 0; index < all.length; index += 1) {
    const match = /^([ \t]*)def[ \t]+([A-Za-z_]\w*)[ \t]*\(/.exec(all[index])
    if (!match) continue
    let to = index
    for (let next = index + 1; next < all.length; next += 1) {
      const line = all[next]
      if (line.trim().length === 0) continue
      if (line.length - line.trimStart().length <= match[1].length) break
      to = next
    }
    blocks.push({ name: match[2], from: index, to, indent: match[1].length })
  }
  return blocks
}

/**
 * True when nothing has been written into this method body yet: a docstring, a
 * `pass`, a comment, and nothing else.
 *
 * This is the guard on the escape hatch. Somebody half way through writing the
 * method is the common case for pressing it, and overwriting what they typed is
 * as unwelcome as appending a second copy of their own signature would be. When
 * this is false the hatch leaves the buffer alone and the panel's prose is the
 * whole of the answer.
 */
export function isUntouchedStub(body: string[]): boolean {
  const meaningful = body.filter((line) => line.trim().length > 0)
  let index = 0
  const first = meaningful[0]?.trim() ?? ''
  const quote = first.startsWith('"""') ? '"""' : first.startsWith("'''") ? "'''" : ''
  if (quote) {
    index = 1
    // A one line docstring opens and closes on the same line; anything else
    // runs until the closing delimiter turns up.
    if (!(first.length > 3 && first.endsWith(quote))) {
      while (index < meaningful.length && !meaningful[index].includes(quote)) index += 1
      // The docstring never closes, so the file is mid edit and whatever is
      // under it was typed by hand. Treat that as touched. Scanning off the end
      // instead leaves an empty remainder, and `every` on nothing is true, which
      // would hand the reference body straight over the top of their work.
      if (index >= meaningful.length) return false
      index += 1
    }
  }
  return meaningful
    .slice(index)
    .every((line) => {
      const text = line.trim()
      return text === 'pass' || text === '...' || text.startsWith('#')
    })
}

/** Move a line by `shift` columns, leaving blank lines alone. */
export function reindent(line: string, shift: number): string {
  if (shift === 0 || line.trim().length === 0) return line
  if (shift > 0) return ' '.repeat(shift) + line
  const drop = -shift
  return line.startsWith(' '.repeat(drop)) ? line.slice(drop) : line.trimStart()
}

/**
 * Write the reference's version of `names` into the solver's buffer.
 *
 * A name the buffer does not declare at all is appended, which is the only
 * place a signature is ever inserted. A name it does declare is filled in
 * place, so the hatch never leaves two copies of the same `def` behind, and
 * only when `isUntouchedStub` says there is nothing there to lose.
 */
export function writeAnswer(current: string, reference: string, names: string[]): string {
  const answerLines = sourceLines(reference)
  const answers = methodBlocks(answerLines)
  let lines = sourceLines(current)

  for (const name of names) {
    const source = answers.find((block) => block.name === name)
    if (!source) continue
    const text = answerLines.slice(source.from, source.to + 1)
    const mine = methodBlocks(lines).find((block) => block.name === name)

    if (!mine) {
      lines = [...sourceLines(lines.join('\n').replace(/\s+$/, '')), '', ...text]
      continue
    }
    if (!isUntouchedStub(lines.slice(mine.from + 1, mine.to + 1))) continue
    const body = text.slice(1).map((line) => reindent(line, mine.indent - source.indent))
    lines = [...lines.slice(0, mine.from + 1), ...body, ...lines.slice(mine.to + 1)]
  }
  return lines.join('\n')
}
