/**
 * What moved inside a changed line. A bug in a diff is often one character,
 * `<=` for `<`, and a whole line painted green hides it.
 */
import type { DiffRow } from '../../lib/review'

export interface Span {
  from: number
  to: number
}

/** The part of each line that differs, or null when the lines share too little to compare. */
export function changedSpans(before: string, after: string): { before: Span; after: Span } | null {
  if (!before.trim() || !after.trim()) return null
  const max = Math.min(before.length, after.length)
  let head = 0
  while (head < max && before[head] === after[head]) head += 1
  let tail = 0
  while (tail < max - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1
  // Whole words read better than the letters two names happen to share.
  const word = /\w/
  while (head > 0 && word.test(before[head - 1]) && (word.test(before[head] ?? '') || word.test(after[head] ?? ''))) head -= 1
  while (tail > 0 && word.test(before[before.length - tail]) && (word.test(before[before.length - tail - 1] ?? '') || word.test(after[after.length - tail - 1] ?? ''))) tail -= 1
  tail = Math.min(tail, before.length - head, after.length - head)
  const kept = before.slice(0, head).trim().length + before.slice(before.length - tail).trim().length
  if (kept < 0.35 * Math.min(before.trim().length, after.trim().length)) return null
  return { before: { from: head, to: before.length - tail }, after: { from: head, to: after.length - tail } }
}

/** Row index to the part of it worth marking. Pairs each removed line with the added one in the same place. */
export function rowSpans(rows: DiffRow[]): Map<number, Span> {
  const found = new Map<number, Span>()
  let index = 0
  while (index < rows.length) {
    if (rows[index].kind !== '-') {
      index += 1
      continue
    }
    const removed: number[] = []
    while (rows[index]?.kind === '-') removed.push(index++)
    const added: number[] = []
    while (rows[index]?.kind === '+') added.push(index++)
    for (let pair = 0; pair < Math.min(removed.length, added.length); pair += 1) {
      const was = rows[removed[pair]]
      const now = rows[added[pair]]
      if (was.kind !== '-' || now.kind !== '+') continue
      const spans = changedSpans(was.text, now.text)
      if (!spans) continue
      if (spans.before.to > spans.before.from) found.set(removed[pair], spans.before)
      if (spans.after.to > spans.after.from) found.set(added[pair], spans.after)
    }
  }
  return found
}

/** Wraps a range of the visible text of highlighted HTML, closing and reopening around its tags. */
export function markHtml(html: string, { from, to }: Span, className: string): string {
  const open = `<mark class="${className}">`
  let out = ''
  let seen = 0
  let inside = false
  for (let index = 0; index < html.length; ) {
    if (html[index] === '<') {
      const end = html.indexOf('>', index) + 1
      out += (inside ? '</mark>' : '') + html.slice(index, end) + (inside ? open : '')
      index = end
      continue
    }
    if (seen === from && !inside && to > from) {
      out += open
      inside = true
    }
    const end = html[index] === '&' ? html.indexOf(';', index) + 1 : index + 1
    out += html.slice(index, end)
    index = end
    seen += 1
    if (seen === to && inside) {
      out += '</mark>'
      inside = false
    }
  }
  return inside ? out + '</mark>' : out
}
