/**
 * The diff a pull request review is read from, and the grade it earns.
 *
 * A review problem has nothing to run. The candidate leaves comments on lines
 * of the new side of the diff, and each planted issue is caught by any comment
 * that lands on it. The answer key is anchored by text (see ReviewIssue), so
 * this module is also where an anchor turns into line numbers.
 */
import type { ReviewFile, ReviewIssue, ReviewSeverity, ReviewSpec } from '../problems/types'

export const SEVERITY_WEIGHT: Record<ReviewSeverity, number> = { critical: 3, major: 2, minor: 1 }
export const SEVERITIES: ReviewSeverity[] = ['critical', 'major', 'minor']

/** How far off a comment can sit and still count. Reviewers comment on the line above or below. */
const SLACK = 1
/** Points off for each comment on a line with no issue, after the first few. */
export const NOISE_FREE = 2
const NOISE_COST = 4
/** What a passing review needs: every critical issue, and this much of the weight. */
export const PASS_SCORE = 70

export interface ReviewComment {
  id: string
  file: string
  /** 1-based, on the new side of the diff. */
  line: number
  severity: ReviewSeverity
  body: string
}

export type DiffRow =
  | { kind: ' ' | '+'; text: string; newLine: number; oldLine?: number }
  | { kind: '-'; text: string; oldLine: number }
  | { kind: 'gap'; start: number; count: number }

/** Unchanged lines kept around each change before the rest folds away. */
const CONTEXT = 3

/**
 * Every line of both sides, paired by a longest common subsequence.
 *
 * The files in a review are a couple of hundred lines at most, so the
 * quadratic table is small and the result is the same diff a reader expects.
 */
export function fullDiff(before: string, after: string): DiffRow[] {
  const a = before === '' ? [] : before.split('\n')
  const b = after === '' ? [] : after.split('\n')
  const cols = b.length + 1
  const table = new Uint32Array((a.length + 1) * cols)
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * cols + j] =
        a[i] === b[j]
          ? table[(i + 1) * cols + j + 1] + 1
          : Math.max(table[(i + 1) * cols + j], table[i * cols + j + 1])
    }
  }
  const rows: DiffRow[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      rows.push({ kind: ' ', text: b[j], oldLine: i + 1, newLine: j + 1 })
      i += 1
      j += 1
    } else if (i < a.length && (j === b.length || table[(i + 1) * cols + j] >= table[i * cols + j + 1])) {
      // Removals first, so a changed line reads as its old self then its new self.
      rows.push({ kind: '-', text: a[i], oldLine: i + 1 })
      i += 1
    } else {
      rows.push({ kind: '+', text: b[j], newLine: j + 1 })
      j += 1
    }
  }
  return rows
}

/**
 * The diff with long unchanged runs folded into gaps. `open` lists the row
 * index of every gap the reader has expanded, so it stays expanded. A run
 * shorter than `least` is not worth a click.
 */
export function foldDiff(rows: DiffRow[], open: ReadonlySet<number>, least = 3): DiffRow[] {
  const near = rows.map(() => false)
  rows.forEach((row, index) => {
    if (row.kind === ' ') return
    for (let k = Math.max(0, index - CONTEXT); k <= Math.min(rows.length - 1, index + CONTEXT); k += 1) {
      near[k] = true
    }
  })
  const out: DiffRow[] = []
  let index = 0
  while (index < rows.length) {
    if (near[index]) {
      out.push(rows[index])
      index += 1
      continue
    }
    let end = index
    while (end < rows.length && !near[end]) end += 1
    if (open.has(index) || end - index < least) {
      out.push(...rows.slice(index, end))
    } else {
      out.push({ kind: 'gap', start: index, count: end - index })
    }
    index = end
  }
  return out
}

/**
 * The spec with every file's line endings made LF.
 *
 * The code under review is imported with `?raw`, and a Windows checkout hands
 * those files over with CRLF endings. A stray carriage return on every line
 * would ride into the highlighted HTML and into anchor matching, so it goes
 * here, once.
 */
export function normalizeSpec(spec: ReviewSpec): ReviewSpec {
  const lf = (text: string) => text.replace(/\r\n?/g, '\n')
  return {
    ...spec,
    files: spec.files.map((file) => ({ ...file, before: lf(file.before), after: lf(file.after) })),
    issues: spec.issues.map((issue) => ({ ...issue, anchor: lf(issue.anchor) })),
  }
}

/** Lines added and removed, for the file header. */
export function diffStat(rows: DiffRow[]): { added: number; removed: number } {
  let added = 0
  let removed = 0
  for (const row of rows) {
    if (row.kind === '+') added += 1
    else if (row.kind === '-') removed += 1
  }
  return { added, removed }
}

/** The 1-based lines of `after` an issue covers, first and last inclusive. */
export function issueLines(file: ReviewFile, issue: ReviewIssue): [number, number] {
  const at = file.after.indexOf(issue.anchor)
  if (at < 0) throw new Error(`Review issue ${issue.id}: anchor not found in ${file.path}`)
  const first = file.after.slice(0, at).split('\n').length
  const last = first + issue.anchor.split('\n').length - 1 + (issue.extra ?? 0)
  return [first, last]
}

export interface IssueVerdict {
  issue: ReviewIssue
  lines: [number, number]
  /** Comments that landed on it. Empty means missed. */
  hits: ReviewComment[]
}

export interface ReviewGrade {
  verdicts: IssueVerdict[]
  /** Comments that landed on no issue. */
  noise: ReviewComment[]
  caught: number
  total: number
  /** 0 to 100, weight caught over weight planted, less the noise cost. */
  score: number
  missedCritical: number
  passed: boolean
}

export function gradeReview(spec: ReviewSpec, comments: ReviewComment[]): ReviewGrade {
  const files = new Map(spec.files.map((file) => [file.path, file]))
  const used = new Set<string>()
  const verdicts: IssueVerdict[] = spec.issues.map((issue) => {
    const lines = issueLines(files.get(issue.file)!, issue)
    const hits = comments.filter(
      (comment) =>
        comment.file === issue.file && comment.line >= lines[0] - SLACK && comment.line <= lines[1] + SLACK,
    )
    hits.forEach((comment) => used.add(comment.id))
    return { issue, lines, hits }
  })
  const noise = comments.filter((comment) => !used.has(comment.id))

  const weight = (verdict: IssueVerdict) => SEVERITY_WEIGHT[verdict.issue.severity]
  const planted = verdicts.reduce((sum, verdict) => sum + weight(verdict), 0)
  const found = verdicts.filter((verdict) => verdict.hits.length > 0)
  const earned = found.reduce((sum, verdict) => sum + weight(verdict), 0)
  const penalty = Math.max(0, noise.length - NOISE_FREE) * NOISE_COST
  const score = Math.max(0, Math.round((100 * earned) / Math.max(planted, 1)) - penalty)
  const missedCritical = verdicts.filter(
    (verdict) => verdict.issue.severity === 'critical' && verdict.hits.length === 0,
  ).length

  return {
    verdicts,
    noise,
    caught: found.length,
    total: verdicts.length,
    score,
    missedCritical,
    passed: missedCritical === 0 && score >= PASS_SCORE,
  }
}

/** Comments are saved as the draft, so a reload keeps a review in progress. */
export function encodeComments(comments: ReviewComment[]): string {
  return JSON.stringify(comments)
}

export function decodeComments(raw: string | undefined): ReviewComment[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is ReviewComment =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.id === 'string' &&
        typeof entry.file === 'string' &&
        typeof entry.line === 'number' &&
        SEVERITIES.includes(entry.severity) &&
        typeof entry.body === 'string',
    )
  } catch {
    return []
  }
}

/**
 * Highlighted source split into lines.
 *
 * The highlighter emits flat spans, and a triple quoted string can run over
 * several lines, so a span still open at a line break is closed there and
 * opened again on the next line. Highlighting line by line instead would lose
 * the string state and colour the rest of a docstring as code.
 */
export function splitHighlighted(html: string): string[] {
  const lines: string[] = []
  let open = ''
  for (const raw of html.split('\n')) {
    let line = open + raw
    const lastOpen = raw.lastIndexOf('<span')
    const lastClose = raw.lastIndexOf('</span>')
    if (lastOpen > lastClose) {
      open = raw.slice(lastOpen, raw.indexOf('>', lastOpen) + 1)
      line += '</span>'
    } else if (open && lastClose < 0) {
      line += '</span>'
    } else {
      open = ''
    }
    lines.push(line)
  }
  return lines
}
