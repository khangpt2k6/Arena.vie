/**
 * A line diff for the terminal's `git diff`, `-` for removed and `+` for
 * added, with two lines of unchanged context around each change.
 *
 * Plain longest common subsequence. The files in a codebase problem are a
 * few hundred lines at most, so the quadratic table is a few hundred
 * thousand cells and not worth anything cleverer.
 */
const CONTEXT = 2

export function lineDiff(before: string, after: string): string[] {
  const a = before.split('\n')
  const b = after.split('\n')
  if (before === '') a.length = 0
  if (after === '') b.length = 0

  const rows = a.length + 1
  const cols = b.length + 1
  const table = new Uint32Array(rows * cols)
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * cols + j] =
        a[i] === b[j]
          ? table[(i + 1) * cols + j + 1] + 1
          : Math.max(table[(i + 1) * cols + j], table[i * cols + j + 1])
    }
  }

  const ops: { kind: ' ' | '-' | '+'; text: string }[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      ops.push({ kind: ' ', text: a[i] })
      i += 1
      j += 1
    } else if (j < b.length && (i === a.length || table[i * cols + j + 1] >= table[(i + 1) * cols + j])) {
      ops.push({ kind: '+', text: b[j] })
      j += 1
    } else {
      ops.push({ kind: '-', text: a[i] })
      i += 1
    }
  }

  // Keep changes plus a little context, and mark the gaps between them.
  const keep = ops.map(() => false)
  ops.forEach((op, index) => {
    if (op.kind === ' ') return
    for (let k = Math.max(0, index - CONTEXT); k <= Math.min(ops.length - 1, index + CONTEXT); k += 1) {
      keep[k] = true
    }
  })
  const lines: string[] = []
  let gap = false
  ops.forEach((op, index) => {
    if (!keep[index]) {
      gap = true
      return
    }
    if (gap && lines.length) lines.push('@@')
    gap = false
    lines.push(`${op.kind} ${op.text}`)
  })
  return lines
}
