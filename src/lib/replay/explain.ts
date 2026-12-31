/**
 * Questions about the code somebody merged, and which code to ask about.
 *
 * The questions come from the engine: it takes a line out of a grading test,
 * runs it, and offers answers the code would give with one of its lines
 * changed. So the right answer is a result, and each wrong one has a line
 * somebody could have misread.
 */
import type { Timeline } from './timeline'
import type { Files } from './types'

export interface Question {
  path: string
  /** "to_cents" or "Promo.discount". */
  name: string
  line: number
  end: number
  /** Constants and helpers the lines below lean on. */
  helpers: string
  setup: string
  ask: string
  answer: string
  /** `note` says how the code would have to read for this to be right: "`<=` on line 12 were `<`". */
  wrong: { text: string; path: string; line: number; note: string }[]
}

interface Definition {
  name: string
  start: number
  end: number
}

/** Functions and methods in a Python file, by indentation. */
export function definitions(source: string): Definition[] {
  const lines = source.split('\n')
  const found: Definition[] = []
  let owner = ''
  lines.forEach((line, index) => {
    const match = /^( {4})?(def|class) (\w+)/.exec(line)
    if (!match) return
    const nested = Boolean(match[1])
    if (match[2] === 'class') {
      if (!nested) owner = match[3]
      return
    }
    if (!nested) owner = ''
    if (nested && !owner) return
    let end = index + 1
    for (let next = index + 1; next < lines.length; next += 1) {
      if (lines[next].trim() === '') continue
      const indent = lines[next].length - lines[next].trimStart().length
      // A signature over several lines closes at the def's own indent.
      if (indent <= (nested ? 4 : 0) && !/^\s*\)/.test(lines[next])) break
      end = next + 1
    }
    found.push({ name: nested ? `${owner}.${match[3]}` : match[3], start: index + 1, end })
  })
  return found
}

/** The lines accepted diffs wrote that are still in the final files. */
export function mergedLines(timeline: Timeline): Record<string, number[]> {
  const wrote = new Map<string, Set<string>>()
  for (const moment of timeline.moments) {
    if (moment.kind !== 'call' || !moment.yes || !moment.path.endsWith('.py') || moment.path.startsWith('tests/')) continue
    const lines = moment.offered.split('\n')
    const known = wrote.get(moment.path) ?? new Set()
    for (const line of moment.lines) if (lines[line - 1].trim().length > 3) known.add(lines[line - 1].trim())
    wrote.set(moment.path, known)
  }
  const found: Record<string, number[]> = {}
  for (const [path, known] of wrote) {
    const kept = (timeline.end[path] ?? '').split('\n').flatMap((line, index) => (known.has(line.trim()) ? [index + 1] : []))
    if (kept.length) found[path] = kept
  }
  return found
}

/** The engine request for questions about what was merged, or null when nothing was. */
export function questionRequest(timeline: Timeline, tests: Files, count: number, seed: number) {
  const focus = mergedLines(timeline)
  const targets: [string, string][] = []
  for (const [path, lines] of Object.entries(focus)) {
    for (const entry of definitions(timeline.end[path])) {
      if (lines.some((line) => line >= entry.start && line <= entry.end)) targets.push([path, entry.name])
    }
  }
  return targets.length ? { files: timeline.end, tests, targets, focus, count, seed } : null
}

/** The options in an order that stays the same for one replay. */
export function optionsOf(question: Question, seed: number): string[] {
  const options = [question.answer, ...question.wrong.map((entry) => entry.text)]
  const weight = (text: string) => {
    let hash = seed | 0
    for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193)
    return hash >>> 0
  }
  return options.sort((a, b) => weight(a) - weight(b))
}

export function seedOf(id: string): number {
  return [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 100_003, 7)
}
