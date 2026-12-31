/**
 * Applies Rook's edits to a Python file that may not look the way it did when
 * the script was written. Functions are found by name and indentation rather
 * than by line, so a candidate who fixed something above or below keeps it.
 */
import type { RookEdit } from './types'

interface Block {
  /** First line, decorators included. */
  start: number
  /** One past the last line with code on it. */
  end: number
  indent: number
}

const indentOf = (line: string) => line.length - line.trimStart().length

/** Lines of the block opened by the `def` or `class` at `head`. */
function blockAt(lines: string[], head: number): Block {
  const indent = indentOf(lines[head])
  let start = head
  while (start > 0 && indentOf(lines[start - 1]) === indent && lines[start - 1].trimStart().startsWith('@')) start -= 1

  // The signature can run over several lines and close at the block's own indent.
  let depth = 0
  let body = head
  for (; body < lines.length; body += 1) {
    const code = lines[body].replace(/(["']).*?\1/g, '').replace(/#.*$/, '')
    for (const char of code) {
      if ('([{'.includes(char)) depth += 1
      else if (')]}'.includes(char)) depth -= 1
    }
    if (depth <= 0 && /:\s*$/.test(code)) break
  }

  let end = body + 1
  for (let index = body + 1; index < lines.length; index += 1) {
    if (lines[index].trim() === '') continue
    if (indentOf(lines[index]) <= indent) break
    end = index + 1
  }
  return { start, end, indent }
}

function headOf(lines: string[], name: string, from: number, to: number, indent: number | null): number {
  const head = new RegExp(`^(\\s*)(?:async\\s+def|def|class)\\s+${name}\\b`)
  for (let index = from; index < to; index += 1) {
    const match = head.exec(lines[index])
    if (match && (indent === null ? match[1] === '' : match[1].length === indent)) return index
  }
  return -1
}

/** Where a top level name, or a method written "Class.method", lives. */
export function findBlock(lines: string[], name: string): Block | null {
  const [first, method] = name.split('.')
  const outer = headOf(lines, first, 0, lines.length, null)
  if (outer < 0) return null
  const block = blockAt(lines, outer)
  if (!method) return block
  const inner = headOf(lines, method, block.start, block.end, block.indent + 4)
  return inner < 0 ? null : blockAt(lines, inner)
}

const indented = (code: string, indent: number) =>
  code
    .replace(/^\n+|\n+$/g, '')
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : ' '.repeat(indent) + line))

function define(lines: string[], edit: Extract<RookEdit, { kind: 'define' }>): string[] | null {
  const found = findBlock(lines, edit.name)
  if (found) return [...lines.slice(0, found.start), ...indented(edit.code, found.indent), ...lines.slice(found.end)]

  const [owner, method] = edit.name.split('.')
  if (method) {
    const outer = findBlock(lines, owner)
    if (!outer) return null
    const after = edit.after ? findBlock(lines, `${owner}.${edit.after}`) : null
    const at = after ? after.end : outer.end
    return [...lines.slice(0, at), '', ...indented(edit.code, outer.indent + 4), ...lines.slice(at)]
  }
  const after = edit.after ? findBlock(lines, edit.after) : null
  if (after) return [...lines.slice(0, after.end), '', '', ...indented(edit.code, 0), ...lines.slice(after.end)]
  return append(lines, edit.code)
}

function append(lines: string[], code: string): string[] {
  let end = lines.length
  while (end > 0 && lines[end - 1].trim() === '') end -= 1
  return [...lines.slice(0, end), '', '', ...indented(code, 0), '']
}

/** isort's order: CONSTANTS, then Classes, then functions. */
function importOrder(a: string, b: string): number {
  const rank = (name: string) => (/^[A-Z0-9_]+$/.test(name) && name.length > 1 ? 0 : /^[A-Z]/.test(name) ? 1 : 2)
  return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)
}

function imports(lines: string[], edit: Extract<RookEdit, { kind: 'imports' }>): string[] {
  const isImport = (line: string) => /^(from\s+\S+\s+import\b|import\s)/.test(line)
  if (edit.from === '') {
    const missing = edit.names.filter((name) => !lines.some((line) => new RegExp(`^import\\s+(.*,\\s*)?${name}\\b`).test(line)))
    if (missing.length === 0) return lines
    const first = lines.findIndex(isImport)
    const at = first < 0 ? afterDocstring(lines) : first
    return [...lines.slice(0, at), ...missing.map((name) => `import ${name}`), ...(first < 0 ? [''] : []), ...lines.slice(at)]
  }

  const at = lines.findIndex((line) => line.startsWith(`from ${edit.from} import`))
  const names = new Set(edit.names)
  let end = at
  if (at >= 0) {
    if (lines[at].includes('(')) while (end < lines.length - 1 && !lines[end].includes(')')) end += 1
    const listed = lines
      .slice(at, end + 1)
      .join(' ')
      .replace(/^from\s+\S+\s+import\s*/, '')
      .replace(/[()]/g, ' ')
    const there = listed.split(',').map((entry) => entry.trim()).filter(Boolean)
    // Nothing to add, so the line stays the way it was written.
    if (edit.names.every((name) => there.includes(name))) return lines
    for (const name of there) names.add(name)
  }
  const sorted = [...names].sort(importOrder)
  const line = `from ${edit.from} import ${sorted.join(', ')}`
  const written = line.length <= 100 ? [line] : [`from ${edit.from} import (`, ...sorted.map((name) => `    ${name},`), ')']
  if (at >= 0) return [...lines.slice(0, at), ...written, ...lines.slice(end + 1)]

  let last = -1
  let depth = 0
  for (let index = 0; index < lines.length; index += 1) {
    if (depth === 0 && isImport(lines[index])) last = index
    if (last >= 0 && (depth > 0 || last === index)) {
      depth += (lines[index].match(/\(/g) ?? []).length - (lines[index].match(/\)/g) ?? []).length
      if (depth > 0 || lines[index].includes(')')) last = index
    }
    if (depth === 0 && /^(def|class|@)/.test(lines[index])) break
  }
  const place = last >= 0 ? last + 1 : afterDocstring(lines)
  return [...lines.slice(0, place), ...written, ...(last < 0 ? [''] : []), ...lines.slice(place)]
}

function afterDocstring(lines: string[]): number {
  const quote = /^("""|''')/.exec(lines[0] ?? '')?.[1]
  if (!quote) return 0
  let end = 0
  if (!lines[0].slice(3).includes(quote)) {
    end = 1
    while (end < lines.length && !lines[end].includes(quote)) end += 1
  }
  end += 1
  while (end < lines.length && lines[end].trim() === '') end += 1
  return end
}

/**
 * The parts of a file that some edits are about, to compare one version with
 * another: the functions and classes they write or, when they only swap lines,
 * which of those lines are gone. A part that is not there yet is empty.
 */
export function partsOf(source: string | undefined, edits: RookEdit[]): string[] {
  const lines = source?.split('\n') ?? []
  const block = (name: string) => {
    const found = findBlock(lines, name)
    return found ? lines.slice(found.start, found.end).join('\n') : ''
  }
  const written = edits.flatMap((edit) => {
    if (edit.kind === 'file') return [source ?? '']
    if (edit.kind === 'define') return [block(edit.name)]
    if (edit.kind === 'append') return [...edit.code.matchAll(/^(?:async def|def|class) (\w+)/gm)].map(([, name]) => block(name))
    return []
  })
  if (written.length) return written
  return edits.map((edit) => (edit.kind === 'swap' && source !== undefined && !source.includes(edit.text) ? 'gone' : ''))
}

/** The file after every edit, or null when one of them no longer fits. */
export function applyEdits(source: string | undefined, edits: RookEdit[]): string | null {
  let text = source
  for (const edit of edits) {
    if (edit.kind === 'file') {
      text = edit.text
      continue
    }
    if (text === undefined) return null
    if (edit.kind === 'swap') {
      if (edit.unless && text.includes(edit.unless)) continue
      const at = text.indexOf(edit.text)
      if (at < 0 && edit.optional) continue
      if (at < 0) return null
      text = text.slice(0, at) + edit.with + text.slice(at + edit.text.length)
      continue
    }
    const lines = text.split('\n')
    const next = edit.kind === 'define' ? define(lines, edit) : edit.kind === 'append' ? append(lines, edit.code) : imports(lines, edit)
    if (!next) return null
    text = next.join('\n')
  }
  return text ?? null
}
