/**
 * The round formats a LeetCode style problem can be dressed in, so practice
 * looks like the editor the company actually hands over.
 *
 * - `leetcode`: `class Solution`, the judge reads the input for you, and the
 *   examples sit in the statement. What the problem files are written in.
 * - `coderpad`: a plain `solution.py`. Top level functions (or the class the
 *   round hands over), no imports given, the first sample hardcoded under
 *   `if __name__ == "__main__":` the way a live pad starts, and a test file
 *   of asserts next to it. CoderPad, HackerRank CodePair and Karat look like
 *   this.
 * - `hackerrank`: a HackerRank OA template. The function stub sits above a
 *   `__main__` block that reads stdin and writes OUTPUT_PATH, and every case
 *   is judged as a program: stdin in, stdout compared.
 *
 * Every shell is generated from the same `<slug>.leetcode.json` spec and the
 * same cases, so a problem is written once. `scripts/gen_formats.ts` writes
 * the starters to `formats.gen.ts`, because a `coderpad` starter carries a
 * sample case and the cases are loaded on demand.
 *
 * Pure on purpose, like leetcode.ts: the app, the judge and the Node scripts
 * all import it.
 */
import { PY_IMPORTS, levelSpec, spaced } from './leetcode'
import type {
  CompanyTag,
  LeetCodeFunctionLevel,
  LeetCodeLevel,
  LeetCodeSpec,
  LeetCodeUnordered,
  Problem,
  RoundFormat,
  TestCase,
} from './types'

/** Which editor each company's coding rounds use. Evidence is in `rounds` in src/data/companyTags.ts. */
export const COMPANY_FORMAT: Record<CompanyTag, RoundFormat> = {
  gemini: 'coderpad',
  hubspot: 'coderpad',
  rippling: 'coderpad',
  microsoft: 'leetcode',
  adobe: 'hackerrank',
  amazon: 'hackerrank',
  decagon: 'coderpad',
  doordash: 'coderpad',
  google: 'leetcode',
  intuit: 'hackerrank',
  linkedin: 'hackerrank',
  meta: 'leetcode',
  mongodb: 'coderpad',
  notion: 'coderpad',
  persona: 'hackerrank',
  servicenow: 'leetcode',
  stripe: 'coderpad',
  tesla: 'coderpad',
  ziprecruiter: 'leetcode',
  morganstanley: 'hackerrank',
  janestreet: 'coderpad',
  citadel: 'hackerrank',
  twosigma: 'hackerrank',
  optiver: 'hackerrank',
  ramp: 'coderpad',
  openai: 'coderpad',
  palantir: 'hackerrank',
}

export const FORMAT_LABEL: Record<RoundFormat, string> = {
  leetcode: 'LeetCode',
  coderpad: 'CoderPad',
  hackerrank: 'HackerRank',
}

/** One line under the badge: what is different from LeetCode. */
export const FORMAT_NOTE: Record<RoundFormat, string> = {
  leetcode: 'class Solution, the judge parses the input for you.',
  coderpad:
    'A plain solution.py: nothing imported for you, the sample hardcoded under __main__, and a test file to read or paste from.',
  hackerrank:
    'HackerRank template: the __main__ block reads stdin and writes OUTPUT_PATH, and every case is judged as a program, stdin in and stdout compared.',
}

/**
 * The format a problem should open in. An explicit `format` wins; otherwise
 * the first tagged company decides. A HackerRank OA question is one function,
 * so a multi part or stateful problem from a HackerRank company opens the way
 * its live CodePair round does instead.
 */
export function resolveFormat(problem: Pick<Problem, 'leetcode' | 'companies' | 'levels'> & { format?: RoundFormat }): RoundFormat {
  const spec = problem.leetcode
  if (!spec) return 'leetcode'
  const wanted = problem.format ?? (problem.companies?.[0] ? COMPANY_FORMAT[problem.companies[0]] : 'leetcode')
  if (wanted === 'leetcode') return 'leetcode'
  const kinds = new Set(spec.levels.map((level) => level.kind))
  if (kinds.size > 1) return 'leetcode'
  if (wanted === 'hackerrank' && !stdinReady(spec, problem.levels.length)) return 'coderpad'
  return wanted
}

/** One function, one stage: the shape a HackerRank OA question has. */
export function stdinReady(spec: LeetCodeSpec, levels: number): boolean {
  return levels <= 1 && spec.levels.length === 1 && spec.levels[0].kind === 'function'
}

// ---- types ------------------------------------------------------------------

type Scalar = 'int' | 'float' | 'str' | 'char' | 'bool'

/** How a value crosses stdin: one line, a counted list, a counted grid, or one JSON line. */
type Shape =
  | { shape: 'scalar'; elem: Scalar }
  | { shape: 'array'; elem: Scalar }
  | { shape: 'grid'; elem: Scalar }
  | { shape: 'json' }

const SCALARS: Record<string, Scalar> = {
  integer: 'int',
  long: 'int',
  double: 'float',
  string: 'str',
  character: 'char',
  boolean: 'bool',
}

/** `integer[]` and `list<integer>` both read as the element type inside. */
function elementOf(type: string): string | undefined {
  const text = type.trim()
  if (text.endsWith('[]')) return text.slice(0, -2).trim()
  const list = /^list<(.*)>$/.exec(text)
  return list ? list[1].trim() : undefined
}

function shapeOf(type: string): Shape {
  const text = type.trim()
  if (SCALARS[text]) return { shape: 'scalar', elem: SCALARS[text] }
  const inner = elementOf(text)
  if (inner && SCALARS[inner]) return { shape: 'array', elem: SCALARS[inner] }
  const deeper = inner ? elementOf(inner) : undefined
  // A grid line is split on spaces, so it only carries values without them.
  if (deeper && SCALARS[deeper] && ['int', 'float', 'char'].includes(SCALARS[deeper])) {
    return { shape: 'grid', elem: SCALARS[deeper] }
  }
  return { shape: 'json' }
}

const HR_SCALAR: Record<Scalar, string> = {
  int: 'INTEGER',
  float: 'DOUBLE',
  str: 'STRING',
  char: 'CHARACTER',
  bool: 'BOOLEAN',
}

/** HackerRank's own name for a type, as its template comments print it. */
function hackerrankType(type: string): string {
  const shape = shapeOf(type)
  const long = /\blong\b/.test(type)
  const scalar = (elem: Scalar) => (long && elem === 'int' ? 'LONG_INTEGER' : HR_SCALAR[elem])
  if (shape.shape === 'scalar') return scalar(shape.elem)
  if (shape.shape === 'array') return `${scalar(shape.elem)}_ARRAY`
  if (shape.shape === 'grid') return `2D_${scalar(shape.elem)}_ARRAY`
  return 'STRING (one line of JSON)'
}

/** Splits `a, b` at the top level only, so `map<string, list<string>>` stays whole. */
function splitTop(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (character === '<') depth += 1
    else if (character === '>') depth -= 1
    else if (character === ',' && depth === 0) {
      parts.push(text.slice(start, index).trim())
      start = index + 1
    }
  }
  parts.push(text.slice(start).trim())
  return parts
}

/** A spec type as a Python annotation: `list<list<string>>` is `List[List[str]]`. */
export function pythonType(type: string): string {
  const text = type.trim()
  if (text === 'void') return 'None'
  if (SCALARS[text]) return { int: 'int', float: 'float', str: 'str', char: 'str', bool: 'bool' }[SCALARS[text]]
  if (text === 'object') return 'dict'
  if (/[|]/.test(text.replace(/<.*>/, '')) || text === 'any') return 'Any'
  const inner = elementOf(text)
  if (inner !== undefined) return /[|]/.test(inner) ? 'List[Any]' : `List[${pythonType(inner)}]`
  const map = /^map<(.*)>$/.exec(text)
  if (map) {
    const [key, value] = splitTop(map[1])
    return `Dict[${pythonType(key)}, ${pythonType(value ?? 'any')}]`
  }
  return 'Any'
}

/** The `typing` names a piece of Python uses, in a stable order. */
function typingNames(code: string): string[] {
  const names = ['Any', 'Dict', 'List', 'Optional', 'Set', 'Tuple', 'Deque', 'DefaultDict', 'Union']
  return names.filter((name) => new RegExp(`\\b${name}\\[|\\b${name}\\b(?!\\s*=)`).test(code))
}

// ---- Python literals ----------------------------------------------------------

const WIDTH = 88

/** A JSON value as Python source. JSON strings are valid Python strings as they are. */
function inline(value: unknown): string {
  if (value === null || value === undefined) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (typeof value === 'number' || typeof value === 'string') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`
  const entries = Object.entries(value as Record<string, unknown>)
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}: ${inline(item)}`).join(', ')}}`
}

/**
 * A value as Python source, broken one item per line when it does not fit,
 * the way a pad's hardcoded sample reads: a list of dicts is one dict a line.
 */
export function pyLiteral(value: unknown, indent = 0): string {
  const flat = inline(value)
  if (indent + flat.length <= WIDTH || value === null || typeof value !== 'object') return flat
  const pad = ' '.repeat(indent + 4)
  const close = ' '.repeat(indent)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return `[\n${value.map((item) => `${pad}${pyLiteral(item, indent + 4)},`).join('\n')}\n${close}]`
  }
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length === 0) return '{}'
  const body = entries
    .map(([key, item]) => `${pad}${JSON.stringify(key)}: ${pyLiteral(item, indent + 4 + JSON.stringify(key).length + 2)},`)
    .join('\n')
  return `{\n${body}\n${close}}`
}

// ---- the CoderPad shell -------------------------------------------------------

const MARKER = (level: number) => `# ---- level ${level} ${'-'.repeat(58)}`

function jsonLines(input: string): unknown[] {
  return input
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
}

/** The case a pad opens with: the first level 1 sample that is not a performance case. */
export function openingCase(tests: TestCase[]): TestCase | undefined {
  const firsts = tests.filter((test) => test.level === 1 && !test.perf)
  return firsts.find((test) => test.sample) ?? firsts[0]
}

/** A stub as a top level function, or as a method when the pad hands over a class. */
function functionStub(level: LeetCodeFunctionLevel, method = false): string {
  const params = level.params.map((param) => `${param.name}: ${pythonType(param.type)}`)
  const signature = (method ? ['self', ...params] : params).join(', ')
  const lines = [`def ${level.name}(${signature}) -> ${pythonType(level.returns)}:`, '    pass']
  return lines.map((line) => (method ? `    ${line}` : line)).join('\n')
}

function snakeCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
}

const MAX_MAIN_CALLS = 12

/** The `__main__` block a pad starts with: the opening sample, run once, printed. */
function mainBlock(spec: LeetCodeSpec, test: TestCase | undefined, padClass?: string): string {
  const head = 'if __name__ == "__main__":'
  if (!test) return `${head}\n    pass`
  const entry = levelSpec(spec, 1)
  const values = jsonLines(test.input)
  if (entry.kind === 'function') {
    const lines = entry.params.map((param, index) => `    ${param.name} = ${pyLiteral(values[index], 4)}`)
    const target = padClass ? `${snakeCase(padClass)}.` : ''
    if (padClass) lines.push(`    ${snakeCase(padClass)} = ${padClass}()`)
    const call = `${target}${entry.name}(${entry.params.map((param) => param.name).join(', ')})`
    if (entry.returns === 'void') lines.push(`    ${call}`, `    print(${entry.params[0]?.name ?? 'None'})`)
    else lines.push(`    print(${call})`)
    return [head, ...lines].join('\n')
  }
  const [ops, args] = values as [string[], unknown[][]]
  const name = snakeCase(entry.className)
  const returns = new Map(entry.methods.map((method) => [method.name, method.returns]))
  const argList = (items: unknown[]) => items.map((item) => inline(item)).join(', ')
  const lines = [`    ${name} = ${entry.className}(${argList(args[0] ?? [])})`]
  const calls = ops.slice(1, 1 + MAX_MAIN_CALLS)
  calls.forEach((op, index) => {
    const call = `${name}.${op}(${argList(args[index + 1] ?? [])})`
    lines.push(returns.get(op) === 'void' ? `    ${call}` : `    print(${call})`)
  })
  if (ops.length - 1 > MAX_MAIN_CALLS) lines.push(`    # ... ${ops.length - 1 - MAX_MAIN_CALLS} more calls in test_cases`)
  return [head, ...lines].join('\n')
}

/**
 * `solution.py` for a pad: imports written out, a stub per level (banded the
 * way every tiered starter is), and the opening sample under `__main__`.
 *
 * A function problem gets top level functions. A design problem keeps the
 * class its LeetCode starter hands over, since the round hands it over too.
 * The `__main__` block sits under a second `level 1` marker so it is visible
 * from the start and stays below every stub as later levels open.
 */
export function coderpadStarter(
  spec: LeetCodeSpec,
  levels: number,
  originalStarter: string,
  tests: TestCase[],
  padClass?: string,
): string {
  const tiered = levels > 1
  const opening = openingCase(tests)
  const parts: string[] = []
  if (spec.levels[0].kind === 'function') {
    const seen = new Set<string>()
    const stubs: string[] = []
    spec.levels.forEach((entry, index) => {
      if (entry.kind !== 'function' || seen.has(entry.name)) return
      seen.add(entry.name)
      const stub = functionStub(entry, Boolean(padClass))
      const marker = padClass ? `    ${MARKER(index + 1)}` : MARKER(index + 1)
      stubs.push(tiered ? `${marker}\n${stub}` : stub)
    })
    // Methods sit one blank line apart inside the class, functions two apart outside.
    if (padClass) parts.push(`class ${padClass}:\n${stubs.join('\n\n')}`)
    else parts.push(...stubs)
  } else {
    // LeetCode's "will be instantiated and called as such" footer belongs to LeetCode, not the pad.
    const cleaned = originalStarter
      .replace(/\r\n?/g, '\n')
      .replace(/\n# Your \w+ object will be instantiated[^\n]*(\n#[^\n]*)*/, '')
    parts.push(cleaned.trim())
  }
  const main = mainBlock(spec, opening, padClass)
  parts.push(tiered ? `${MARKER(1)}\n${main}` : main)
  const body = parts.join('\n\n\n')
  const typing = typingNames(body)
  const header = typing.length ? `from typing import ${typing.join(', ')}\n\n\n` : ''
  return `${header}${body}\n`
}

/** The test file a pad ships: every visible case as one assert, ready to read or paste. */
export function coderpadTests(spec: LeetCodeSpec, tests: TestCase[], maxLevel: number, padClass?: string): string {
  const shown = tests.filter((test) => test.sample && !test.perf && test.level <= maxLevel)
  const names = new Set<string>()
  const blocks: string[] = []
  for (const entry of spec.levels.slice(0, maxLevel)) {
    if (entry.kind === 'function') names.add(padClass ?? entry.name)
    else names.add(entry.className)
  }
  blocks.push(`from solution import ${[...names].join(', ')}`)
  shown.forEach((test, index) => {
    const entry = levelSpec(spec, test.level)
    const values = jsonLines(test.input)
    const title = `def test_${index + 1}():`
    const comment = `    # ${test.name}`
    if (isDigest(test.expected)) {
      blocks.push([title, comment, '    pass  # the answer is too large to print here'].join('\n'))
      return
    }
    const expected = JSON.parse(test.expected)
    if (entry.kind === 'function') {
      const assigns = entry.params.map((param, at) => `    ${param.name} = ${pyLiteral(values[at], 4)}`)
      const target = padClass ? `${padClass}().` : ''
      const call = `${target}${entry.name}(${entry.params.map((param) => param.name).join(', ')})`
      const lines = [title, comment, ...assigns]
      if (entry.returns === 'void') {
        lines.push(`    ${call}`, `    assert ${entry.params[0].name} == ${pyLiteral(expected, 4)}`)
      } else {
        const got = unorderedCall(call, entry.unordered)
        lines.push(`    assert ${got} == ${unorderedValue(expected, entry.unordered)}`)
      }
      blocks.push(lines.join('\n'))
      return
    }
    const [ops, args] = values as [string[], unknown[][]]
    const name = snakeCase(entry.className)
    const lines = [title, comment, `    ${name} = ${entry.className}(${(args[0] ?? []).map(inline).join(', ')})`]
    const answers = expected as unknown[]
    const returns = new Map(entry.methods.map((method) => [method.name, method.returns]))
    ops.slice(1).forEach((op, at) => {
      const call = `${name}.${op}(${(args[at + 1] ?? []).map(inline).join(', ')})`
      lines.push(returns.get(op) === 'void' ? `    ${call}` : `    assert ${call} == ${inline(answers[at + 1])}`)
    })
    blocks.push(lines.join('\n'))
  })
  return blocks.join('\n\n\n') + '\n'
}

function unorderedCall(call: string, order: LeetCodeUnordered | undefined): string {
  if (order === 'deep') return `sorted(sorted(row) for row in ${call})`
  if (order === 'outer') return `sorted(${call})`
  return call
}

function unorderedValue(value: unknown, order: LeetCodeUnordered | undefined): string {
  if (!order || !Array.isArray(value)) return pyLiteral(value, 4)
  const rows = order === 'deep' ? value.map((row) => (Array.isArray(row) ? canonSort(row, true) : row)) : value
  return pyLiteral(canonSort(rows, false), 4)
}

// ---- the HackerRank shell -----------------------------------------------------

function readScalar(target: string, elem: Scalar): string {
  if (elem === 'int') return `${target} = int(input().strip())`
  if (elem === 'float') return `${target} = float(input().strip())`
  if (elem === 'bool') return `${target} = input().strip().lower() == 'true'`
  return `${target} = input()`
}

function readParam(name: string, type: string): string[] {
  const shape = shapeOf(type)
  if (shape.shape === 'scalar') return [readScalar(name, shape.elem)]
  if (shape.shape === 'array') {
    return [
      `${name}_count = int(input().strip())`,
      '',
      `${name} = []`,
      '',
      `for _ in range(${name}_count):`,
      `    ${readScalar(`${name}_item`, shape.elem)}`,
      `    ${name}.append(${name}_item)`,
    ]
  }
  if (shape.shape === 'grid') {
    const row =
      shape.elem === 'int'
        ? 'list(map(int, input().rstrip().split()))'
        : shape.elem === 'float'
          ? 'list(map(float, input().rstrip().split()))'
          : 'input().rstrip().split()'
    return [
      `${name}_rows = int(input().strip())`,
      `${name}_columns = int(input().strip())`,
      '',
      `${name} = []`,
      '',
      `for _ in range(${name}_rows):`,
      `    ${name}.append(${row})`,
    ]
  }
  return [`${name} = json.loads(input())`]
}

function writeResult(target: string, type: string): string[] {
  const shape = shapeOf(type)
  const text = (elem: Scalar, value: string) => (elem === 'bool' ? `('true' if ${value} else 'false')` : `str(${value})`)
  if (shape.shape === 'scalar') return [`fptr.write(${text(shape.elem, target)} + '\\n')`]
  if (shape.shape === 'array') {
    const joined = shape.elem === 'bool' ? `'\\n'.join(${text('bool', 'x')} for x in ${target})` : `'\\n'.join(map(str, ${target}))`
    return [`fptr.write(${joined})`, `fptr.write('\\n')`]
  }
  if (shape.shape === 'grid') {
    return [`fptr.write('\\n'.join([' '.join(map(str, x)) for x in ${target}]))`, `fptr.write('\\n')`]
  }
  return [`fptr.write(json.dumps(${target}, separators=(',', ':')) + '\\n')`]
}

/** The type the judged answer is printed as: the edited argument for an in place method. */
function answerType(level: LeetCodeFunctionLevel): string {
  return level.returns === 'void' || level.prefix ? level.params[0].type : level.returns
}

function usesJson(level: LeetCodeFunctionLevel): boolean {
  return [...level.params.map((param) => param.type), answerType(level)].some((type) => shapeOf(type).shape === 'json')
}

/** The HackerRank template for a one function problem. Its stub has no body, as HackerRank's does. */
export function hackerrankStarter(spec: LeetCodeSpec): string {
  const level = spec.levels[0] as LeetCodeFunctionLevel
  const names = level.params.map((param) => param.name)
  const imports = ['math', 'os', 'random', 're', 'sys', ...(usesJson(level) ? ['json'] : [])]
  const accepts =
    level.params.length === 1
      ? [`# The function accepts ${hackerrankType(level.params[0].type)} ${names[0]} as parameter.`]
      : [
          '# The function accepts following parameters:',
          ...level.params.map((param, index) => `#  ${index + 1}. ${hackerrankType(param.type)} ${param.name}`),
        ]
  const returns =
    level.returns === 'void'
      ? `# The function edits ${names[0]} in place and returns nothing.`
      : `# The function is expected to return ${/^[AEIOU]/.test(hackerrankType(level.returns)) ? 'an' : 'a'} ${hackerrankType(level.returns)}.`
  const call = `${level.name}(${names.join(', ')})`
  const answer: string[] =
    level.returns === 'void'
      ? [`${call}`, '', ...writeResult(names[0], level.params[0].type)]
      : level.prefix
        ? [`k = ${call}`, '', `result = ${names[0]}[:k]`, '', ...writeResult('result', level.params[0].type)]
        : [`result = ${call}`, '', ...writeResult('result', level.returns)]
  const reads = level.params.flatMap((param) => [...readParam(param.name, param.type), ''])
  const main = ["fptr = open(os.environ['OUTPUT_PATH'], 'w')", '', ...reads, ...answer, '', 'fptr.close()']
  return [
    '#!/bin/python3',
    '',
    ...imports.map((name) => `import ${name}`),
    '',
    '#',
    `# Complete the '${level.name}' function below.`,
    '#',
    returns,
    ...accepts,
    '#',
    '',
    `def ${level.name}(${names.join(', ')}):`,
    '    # Write your code here',
    '',
    "if __name__ == '__main__':",
    ...main.map((line) => (line ? `    ${line}` : '')),
    '',
  ].join('\n')
}

/** Everything from `if __name__` down: what a HackerRank reference borrows from the template. */
export function mainOf(starter: string): string {
  const at = starter.search(/^if __name__ == ['"]__main__['"]:/m)
  return at < 0 ? '' : starter.slice(at)
}

// ---- stdin and stdout ---------------------------------------------------------

/** A large answer is stored as a digest, see LARGE_ANSWER_BYTES. It cannot be printed back. */
export function isDigest(expected: string): boolean {
  return /\(\d+ bytes of JSON, sha256 [0-9a-f]+\)\s*$/.test(expected)
}

function scalarText(value: unknown, elem: Scalar): string {
  if (value === null || value === undefined) return 'None'
  if (elem === 'bool') return value ? 'true' : 'false'
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function writeValue(value: unknown, type: string): string[] {
  const shape = shapeOf(type)
  if (shape.shape === 'scalar') return [scalarText(value, shape.elem)]
  if (shape.shape === 'json' || !Array.isArray(value)) return [JSON.stringify(value)]
  if (shape.shape === 'array') return value.map((item) => scalarText(item, shape.elem))
  return value.map((row) => (Array.isArray(row) ? row.map((item) => scalarText(item, shape.elem)).join(' ') : ''))
}

function readValue(value: unknown, type: string): string[] {
  const shape = shapeOf(type)
  if (shape.shape === 'scalar') return [scalarText(value, shape.elem)]
  if (shape.shape === 'json' || !Array.isArray(value)) return [JSON.stringify(value)]
  if (shape.shape === 'array') return [String(value.length), ...value.map((item) => scalarText(item, shape.elem))]
  const first = value[0]
  const columns = Array.isArray(first) ? first.length : 0
  return [
    String(value.length),
    String(columns),
    ...value.map((row) => (Array.isArray(row) ? row.map((item) => scalarText(item, shape.elem)).join(' ') : '')),
  ]
}

/** A case's JSON lines as the stdin the HackerRank template reads. */
export function toStdin(spec: LeetCodeSpec, input: string): string {
  const level = spec.levels[0] as LeetCodeFunctionLevel
  const values = jsonLines(input)
  return level.params.flatMap((param, index) => readValue(values[index], param.type)).join('\n') + '\n'
}

/** A case's canonical JSON answer as the stdout the template writes. */
export function toStdout(spec: LeetCodeSpec, expected: string): string {
  const level = spec.levels[0] as LeetCodeFunctionLevel
  return writeValue(JSON.parse(expected), answerType(level)).join('\n')
}

/**
 * A case as HackerRank holds it: stdin in, stdout out. A case whose answer is
 * only kept as a digest stays in JSON and is judged through the function,
 * flagged `viaFunction`.
 *
 * The suite itself stays JSON lines, since the JavaScript shell is still the
 * LeetCode one; a Python run converts each case on the way in.
 */
export function stdinCase(spec: LeetCodeSpec, test: TestCase): TestCase {
  if (isDigest(test.expected)) return { ...test, viaFunction: true }
  return { ...test, input: toStdin(spec, test.input), expected: toStdout(spec, test.expected) }
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character])
}

/** A list or a grid crosses stdin as a count and then a line per item or row. */
function counted(type: string): boolean {
  const { shape } = shapeOf(type)
  return shape === 'array' || shape === 'grid'
}

/**
 * The statement's examples the way HackerRank prints them: Sample Input N as
 * the raw stdin, Sample Output N as the raw stdout, numbered from 0.
 *
 * A list is a line per item there, which runs long and reads badly, so a
 * sample with one is spelled `name = [..]` first and its raw lines fold away
 * under it.
 */
export function stdinExamplesFor(spec: LeetCodeSpec, tests: TestCase[]): string {
  const level = spec.levels[0] as LeetCodeFunctionLevel
  const shown = tests.filter((test) => test.sample && !test.perf && !isDigest(test.expected))
  const pre = (body: string) => `<pre class="lc-example-body">${escape(body.replace(/\n$/, ''))}</pre>`
  const block = (title: string, body: string) => `<p><strong class="example">${title}</strong></p>${pre(body)}`
  const folded = (title: string, readable: string, raw: string, stream: string) => {
    const lines = raw.replace(/\n$/, '').split('\n').length
    const count = `${lines} ${lines === 1 ? 'line' : 'lines'}`
    return `${block(title, readable)}<details class="lc-raw"><summary>Raw ${stream} (${count})</summary>${pre(raw)}</details>`
  }
  return shown
    .map((test, index) => {
      const values = jsonLines(test.input)
      const stdin = toStdin(spec, test.input)
      const stdout = toStdout(spec, test.expected)
      const named = level.params.map((param, at) => `${param.name} = ${spaced(values[at])}`).join('\n')
      const input = level.params.some((param) => counted(param.type))
        ? folded(`Sample Input ${index}`, named, stdin, 'stdin')
        : block(`Sample Input ${index}`, stdin)
      const output = counted(answerType(level))
        ? folded(`Sample Output ${index}`, spaced(JSON.parse(test.expected)), stdout, 'stdout')
        : block(`Sample Output ${index}`, stdout)
      const explanation = test.explanation ? block(`Explanation ${index}`, test.explanation) : ''
      return `<div class="lc-example">${input}${output}${explanation}</div>`
    })
    .join('\n')
}

/** Python's `sorted` on canonical JSON keys, the same order `_oa_sort` uses. */
export function canonSort(value: unknown[], deep: boolean): unknown[] {
  const items = deep ? value.map((item) => (Array.isArray(item) ? canonSort(item, true) : item)) : [...value]
  const keyed = items.map((item) => [JSON.stringify(item), item] as const)
  keyed.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return keyed.map((pair) => pair[1])
}

const TOLERANCE = 1e-5 + 1e-12

function sameNumber(a: string, b: string): boolean {
  if (a.trim() === '' || b.trim() === '') return false
  const x = Number(a)
  const y = Number(b)
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= TOLERANCE
}

function sameJson(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= TOLERANCE
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => sameJson(item, b[index]))
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const left = Object.keys(a as object).sort()
    const right = Object.keys(b as object).sort()
    return (
      JSON.stringify(left) === JSON.stringify(right) &&
      left.every((key) => sameJson((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
    )
  }
  return JSON.stringify(a) === JSON.stringify(b)
}

function sameLine(a: string, b: string): boolean {
  if (a === b) return true
  try {
    if (/^[[{]/.test(a.trim())) return sameJson(JSON.parse(a), JSON.parse(b))
  } catch {
    // Not JSON on one side: compare token by token below.
  }
  const left = a.trim().split(/\s+/)
  const right = b.trim().split(/\s+/)
  return left.length === right.length && left.every((token, index) => token === right[index] || sameNumber(token, right[index]))
}

function outputLines(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\s+$/, '').split('\n').map((line) => line.replace(/[ \t]+$/, ''))
}

/**
 * Whether a program's stdout matches the expected stdout. Trailing spaces and
 * blank tail lines never count, numbers match within 1e-5 the way the JSON
 * judge rounds them, and an answer that may come back in any order is sorted
 * first: its lines for `outer`, and each line's tokens too for `deep`.
 */
export function sameStdout(spec: LeetCodeSpec, actual: string, expected: string): boolean {
  const level = spec.levels[0] as LeetCodeFunctionLevel
  const order = level.unordered
  if (shapeOf(answerType(level)).shape === 'json' && order) {
    try {
      const deep = order === 'deep'
      return sameJson(canonSort(JSON.parse(actual), deep), canonSort(JSON.parse(expected), deep))
    } catch {
      return false
    }
  }
  let got = outputLines(actual)
  let want = outputLines(expected)
  if (order === 'deep') {
    const tokens = (line: string) => line.split(/\s+/).sort().join(' ')
    got = got.map(tokens)
    want = want.map(tokens)
  }
  if (order) {
    got = [...got].sort()
    want = [...want].sort()
  }
  if (got.length === 1 && got[0] === '' && want.length === 1 && want[0] === '') return true
  return got.length === want.length && got.every((line, index) => sameLine(line, want[index]))
}

// ---- references -----------------------------------------------------------------

/** The LeetCode prelude as ordinary import lines, for a reference that leaned on it. */
const IMPORT_LINES = PY_IMPORTS.split(/;\s*/).join('\n')

/**
 * A LeetCode reference made to run in a format with no prelude: the imports
 * it relied on written out, and for a HackerRank problem a top level function
 * that hands over to `Solution`, plus the template's `__main__` so it runs as
 * a program.
 */
export function formatReference(format: RoundFormat, spec: LeetCodeSpec, reference: string, starter: string): string {
  const body = `${IMPORT_LINES}\n\n\n${reference.replace(/\r\n?/g, '\n').trim()}\n`
  if (format !== 'hackerrank') return body
  const level = spec.levels[0] as LeetCodeFunctionLevel
  const defined = new RegExp(`^def ${level.name}\\(`, 'm').test(reference)
  const adapter = defined ? '' : `\n\ndef ${level.name}(*args):\n    return Solution().${level.name}(*args)\n`
  // The template's own imports (os for OUTPUT_PATH, json for a JSON line) go with its __main__.
  const template = starter.split('\n').filter((line) => /^import \w+$/.test(line))
  return `${template.join('\n')}\n${body}${adapter}\n\n${mainOf(starter)}`
}

/** The spec entries a pad's `from solution import` line names, for display. */
export function exportedNames(spec: LeetCodeSpec): string[] {
  return [...new Set(spec.levels.map((entry: LeetCodeLevel) => (entry.kind === 'function' ? entry.name : entry.className)))]
}
