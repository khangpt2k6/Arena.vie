/**
 * Turning a pile of pasted test cases into rows, so an interviewer with thirty
 * cases does not press Add case thirty times.
 *
 * Three shapes are read, because they are the three an interviewer already has
 * on hand:
 *
 * - JSON, the shape a script or a model hands back:
 *   `[{"input": "1 2", "expected": "3"}]`, or `[["1 2", "3"]]`
 * - Input and Output blocks, the shape LeetCode and HackerRank print examples
 *   in, and the shape anybody types by hand:
 *
 *       Input:
 *       1 2
 *       Output:
 *       3
 *
 * - HackerRank's test case files, `input00.txt` beside `output00.txt`, paired
 *   by their number.
 *
 * Pure on purpose, so scripts/check_import_cases.ts can pin every shape.
 */

export interface ImportedCase {
  name: string
  input: string
  expected: string
  hidden: boolean
}

export interface ImportResult {
  cases: ImportedCase[]
  format: 'json' | 'blocks' | 'files' | null
  /** Set when nothing could be read. The cases are then empty. */
  error: string | null
  /** Cases with no expected output. Allowed, but almost always a slip. */
  missingExpected: number
}

export const MAX_IMPORT = 500

const INPUT_KEYS = ['input', 'stdin', 'in']
const EXPECTED_KEYS = ['expected', 'output', 'stdout', 'out', 'expected_output', 'expectedOutput', 'answer']

function text(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === undefined || value === null) return ''
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

function pick(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (key in row) return row[key]
  }
  return undefined
}

function finish(cases: ImportedCase[], format: ImportResult['format']): ImportResult {
  if (!cases.length) {
    return { cases: [], format, error: 'No cases found.', missingExpected: 0 }
  }
  if (cases.length > MAX_IMPORT) {
    return {
      cases: [],
      format,
      error: `${cases.length} cases is more than ${MAX_IMPORT}. Split the import.`,
      missingExpected: 0,
    }
  }
  return {
    cases,
    format,
    error: null,
    missingExpected: cases.filter((entry) => !entry.expected.trim()).length,
  }
}

function fromJson(value: unknown): ImportResult {
  // `{"cases": [...]}` and `{"tests": [...]}` are as common as a bare array.
  const list = Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? (pick(value as Record<string, unknown>, ['cases', 'tests', 'testcases', 'testCases']) as unknown)
      : null
  if (!Array.isArray(list)) {
    return { cases: [], format: 'json', error: 'JSON must be a list of cases.', missingExpected: 0 }
  }
  const cases: ImportedCase[] = []
  for (const [index, row] of list.entries()) {
    if (Array.isArray(row)) {
      cases.push({ name: '', input: text(row[0]), expected: text(row[1]), hidden: false })
    } else if (row && typeof row === 'object') {
      const entry = row as Record<string, unknown>
      cases.push({
        name: text(pick(entry, ['name', 'title', 'label'])),
        input: text(pick(entry, INPUT_KEYS)),
        expected: text(pick(entry, EXPECTED_KEYS)),
        hidden: entry.hidden === true,
      })
    } else {
      return {
        cases: [],
        format: 'json',
        error: `Case ${index + 1} is not an object or a pair.`,
        missingExpected: 0,
      }
    }
  }
  return finish(cases, 'json')
}

// "Input:", "Sample Input 0", "### Input", "--- input", "Input (hidden): 1 2",
// "Expected output:", "stdout". Anything after the colon is the first line.
// Markdown bold around the label, as LeetCode copies it, is allowed.
const MARKER =
  /^\s*(?:#{1,6}\s*|[-=]{3,}\s*)?(?:\*\*)?(?:sample\s+)?(input|stdin|expected(?:\s+output)?|output|stdout)(?:\s+\d+)?\s*(?:\(([^)]*)\))?\s*(?:\*\*)?\s*(?:[-=]{3,}\s*)?(?::\s*(?:\*\*)?\s*(.*))?$/i
// "Example 2:", "Case 3 - empty list", "## Test 4". Starts a new case and names
// it. Needs a number or a colon, so a line of input that is just "test" stays input.
const HEADER = /^\s*(?:#{1,6}\s*)?(?:\*\*)?((?:test\s*)?case|example|test)\s*#?\s*(\d+)?\s*(?:\*\*)?\s*(?:([:.)-])\s*(.*))?$/i
// LeetCode prints these after each example. They belong to neither side.
const ASIDE = /^\s*(?:#{1,6}\s*)?(?:\*\*)?(explanation|note|constraints)(?:\*\*)?\s*:/i

function trimBlock(lines: string[]): string {
  let start = 0
  let end = lines.length
  while (start < end && !lines[start].trim()) start += 1
  while (end > start && !lines[end - 1].trim()) end -= 1
  return lines.slice(start, end).join('\n')
}

function fromBlocks(source: string): ImportResult {
  const cases: ImportedCase[] = []
  let current: { name: string; hidden: boolean; input: string[] | null; expected: string[] | null } | null = null
  let side: 'input' | 'expected' | null = null
  let pendingName = ''
  let sawMarker = false

  const close = () => {
    if (current && (current.input !== null || current.expected !== null)) {
      cases.push({
        name: current.name,
        input: trimBlock(current.input ?? []),
        expected: trimBlock(current.expected ?? []),
        hidden: current.hidden,
      })
    }
    current = null
    side = null
  }

  for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
    const marker = MARKER.exec(line)
    if (marker) {
      sawMarker = true
      const isInput = /^(input|stdin)$/i.test(marker[1])
      const label = (marker[2] ?? '').trim()
      const hidden = /\bhidden\b/i.test(label)
      const named = label.replace(/\bhidden\b/i, '').replace(/^[\s,;-]+|[\s,;-]+$/g, '')
      // An input after a finished case, or a second input, starts the next case.
      if (isInput && (!current || current.input !== null)) {
        close()
        current = { name: pendingName, hidden: false, input: null, expected: null }
        pendingName = ''
      }
      // An output with no input before it is a case with no stdin.
      if (!current || (!isInput && current.expected !== null)) {
        close()
        current = { name: pendingName, hidden: false, input: null, expected: null }
        pendingName = ''
      }
      if (hidden) current.hidden = true
      if (named) current.name = named
      side = isInput ? 'input' : 'expected'
      const first = marker[3] !== undefined && marker[3].trim() ? [marker[3]] : []
      if (isInput) current.input = first
      else current.expected = first
      continue
    }
    const header = HEADER.exec(line)
    if (header && (header[2] !== undefined || header[3] !== undefined)) {
      close()
      pendingName = (header[4] ?? '').trim() || line.trim().replace(/[:#*\s]+$/, '').replace(/^[#*\s]+/, '')
      continue
    }
    if (ASIDE.test(line)) {
      side = null
      continue
    }
    if (!current || !side) continue
    if (side === 'input') current.input!.push(line)
    else current.expected!.push(line)
  }
  close()

  if (!sawMarker) {
    return {
      cases: [],
      format: null,
      error: 'No Input or Output lines found. Paste JSON, or label each part Input: and Output:.',
      missingExpected: 0,
    }
  }
  return finish(cases, 'blocks')
}

/** Reads whatever was pasted. */
export function parseCases(source: string): ImportResult {
  const trimmed = source.trim()
  if (!trimmed) return { cases: [], format: null, error: null, missingExpected: 0 }
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      return fromJson(JSON.parse(trimmed))
    } catch {
      // Not JSON after all. A block format can open with a bracket too.
    }
  }
  return fromBlocks(source)
}

/**
 * Pairs HackerRank style case files: `input00.txt` with `output00.txt`, and
 * the variations people zip up (`in1.txt`, `1.in`, `test_3_expected.txt`).
 * Returns null when the files are not that shape, so the caller can read a
 * single file as a paste instead.
 */
export function pairFiles(files: { name: string; text: string }[]): ImportResult | null {
  const inputs = new Map<string, string>()
  const outputs = new Map<string, string>()
  for (const file of files) {
    const base = file.name.split(/[\\/]/).pop()!.toLowerCase()
    const number = /(\d+)(?!.*\d)/.exec(base)?.[1]
    if (number === undefined) continue
    const key = String(Number(number))
    if (/(^|[^a-z])(in|input|stdin)([^a-z]|$)/.test(base)) inputs.set(key, file.text)
    else if (/(^|[^a-z])(out|output|stdout|expected|ans|answer)([^a-z]|$)/.test(base)) outputs.set(key, file.text)
  }
  const keys = [...new Set([...inputs.keys(), ...outputs.keys()])].sort((a, b) => Number(a) - Number(b))
  if (!keys.length || !outputs.size) return null
  const cases = keys.map((key) => ({
    name: `Case ${key}`,
    input: (inputs.get(key) ?? '').replace(/\r\n/g, '\n').replace(/\n+$/, ''),
    expected: (outputs.get(key) ?? '').replace(/\r\n/g, '\n').replace(/\n+$/, ''),
    hidden: false,
  }))
  return finish(cases, 'files')
}
