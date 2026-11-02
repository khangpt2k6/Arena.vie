/**
 * The practice track's LeetCode format: runners generated from a spec, the
 * answer compared as canonical JSON, and the statement's examples and the
 * console's case view drawn from the same cases.
 *
 * A problem in this format ships `<slug>.leetcode.json` instead of runner
 * files. Each case's input is LeetCode's raw testcase, one JSON value per
 * line: one line per parameter for a function, or the operations line and the
 * arguments line for a design problem. The runner parses those lines, calls
 * the solver's code, and emits the answer as one line of canonical JSON. The
 * Python and JavaScript runners print the same bytes for the same answer, so
 * one `expected` serves both languages.
 *
 * Pure on purpose: no runtime, no `?raw` import. The judge, the problem page,
 * the interview room and the Node scripts (verify, fill_expected through
 * scripts/leetcode_runner.ts) all import it.
 */
import type { LanguageId } from '../lib/runtime/types'
import { diagramFor } from './diagrams'
import type {
  LeetCodeDesignLevel,
  LeetCodeFunctionLevel,
  LeetCodeLevel,
  LeetCodeSpec,
  Problem,
  RoundFormat,
  TestCase,
} from './types'

/**
 * A runner that opens with this line asks the harness to run the rest of the
 * line in the solver's namespace before the solver's file. That is how a
 * LeetCode style file can use `List[int]` or `deque` without importing them,
 * the way it can on LeetCode, without shifting its line numbers by one.
 * src/lib/runtime/py/harness.py, scripts/verify.ts and
 * scripts/fill_expected.py all honour it.
 */
export const PRELUDE_MARK = '# @@prelude: '

/**
 * An answer whose JSON is longer than this many UTF-8 bytes is printed as a
 * digest: its two ends, its size and a SHA-256 prefix. A case that builds a
 * 200,000 character string would otherwise put that string in tests.json and
 * in the console.
 */
export const LARGE_ANSWER_BYTES = 4096

const HEAD_CHARS = 32

/** The spec entry a level runs. A level past the end reuses the last one. */
export function levelSpec(spec: LeetCodeSpec, level: number): LeetCodeLevel {
  const index = Math.min(Math.max(level, 1), spec.levels.length) - 1
  return spec.levels[index]
}

// ---- the Python runner ------------------------------------------------------

/**
 * What LeetCode's own Python has in scope, as one line, with the builtins
 * last so `pow` is not math's two argument one. Every Python runner hands it
 * to the harness through PRELUDE_MARK, so a file that passes on LeetCode
 * passes here without adding imports.
 */
export const PY_IMPORTS =
  'from typing import *; from collections import *; from heapq import *; from bisect import *; ' +
  'from itertools import *; from functools import *; from math import *; ' +
  'import collections, heapq, bisect, itertools, functools, math, string, re; from builtins import *'

/**
 * How a Python answer becomes canonical JSON: floats rounded to 5 places and
 * printed as ints when integral, tuples as lists, compact separators, and an
 * optional sort for answers that may come back in any order. The JavaScript
 * runner below matches it value for value, which is what lets one `expected`
 * serve both languages.
 */
const PY_JSON_HELPERS = [
  'def _oa_norm(value):',
  '    if isinstance(value, float):',
  '        value = round(value, 5)',
  '        return int(value) if value.is_integer() else value',
  '    if isinstance(value, (list, tuple)):',
  '        return [_oa_norm(item) for item in value]',
  '    return value',
  '',
  'def _oa_key(value):',
  "    return _oa_json.dumps(value, separators=(',', ':'), ensure_ascii=False)",
  '',
  'def _oa_sort(value, deep):',
  '    if isinstance(value, list):',
  '        items = [_oa_sort(item, True) for item in value] if deep else value',
  '        return sorted(items, key=_oa_key)',
  '    return value',
]

function pythonEmit(): string[] {
  return [
    'def _oa_emit(value):',
    '    text = _oa_key(value)',
    "    raw = text.encode('utf-8')",
    `    if len(raw) > ${LARGE_ANSWER_BYTES}:`,
    "        digest = _oa_hashlib.sha256(raw).hexdigest()[:16]",
    `        text = '%s ... %s  (%d bytes of JSON, sha256 %s)' % (text[:${HEAD_CHARS}], text[-${HEAD_CHARS}:], len(raw), digest)`,
    '    emit(text)',
  ]
}

function pythonLines(count: number, what: string): string[] {
  return [
    '    lines = [line for line in TEST_INPUT.splitlines() if line.strip()]',
    `    if len(lines) != ${count}:`,
    `        raise ValueError('expected ${count} input line${count === 1 ? '' : 's'} (${what}), got %d' % len(lines))`,
  ]
}

/**
 * A LeetCode file keeps the method on `Solution`. A pad or HackerRank file
 * defines it at the top level, so that is looked up first, and `Solution` is
 * still accepted after it: a draft written before the format changed, or a
 * reference written the LeetCode way, keeps working.
 */
function pythonCall(level: LeetCodeFunctionLevel, topLevel: boolean, padClass?: string): string[] {
  if (!topLevel) {
    return [
      "    if 'Solution' not in globals():",
      `        raise NameError('class Solution is not defined. Keep the class from the starter and write ${level.name} inside it.')`,
      '    solver = Solution()',
      `    result = solver.${level.name}(*args)`,
    ]
  }
  // Only a function the solver's file defined counts: `from itertools import *`
  // also puts a `compress` in scope.
  // A pad that hands over a class (`padClass`) is asked for that class first.
  const owner = padClass ? `class ${padClass}` : `def ${level.name}(...)`
  return [
    `    solver = globals().get('${level.name}')`,
    "    if not callable(solver) or getattr(solver, '__module__', None) != __name__:",
    `        holder = next((globals()[name] for name in ${JSON.stringify([padClass, 'Solution'].filter(Boolean))} if name in globals()), None)`,
    '        if holder is None:',
    `            raise NameError('${level.name} is not defined. Keep ${owner} from the starter.')`,
    `        solver = getattr(holder(), '${level.name}')`,
    '    result = solver(*args)',
  ]
}

function pythonFunction(level: LeetCodeFunctionLevel, topLevel: boolean, padClass?: string): string[] {
  const names = level.params.map((param) => param.name).join(', ')
  const order = level.unordered
  return [
    'def _oa_main():',
    ...pythonLines(level.params.length, `one JSON value per parameter: ${names}`),
    '    args = [_oa_json.loads(line) for line in lines]',
    ...pythonCall(level, topLevel, padClass),
    ...(level.returns === 'void' ? ['    result = args[0]'] : []),
    ...(level.prefix
      ? ['    if isinstance(result, int) and not isinstance(result, bool) and result >= 0:', '        result = args[0][:result]']
      : []),
    '    result = _oa_norm(result)',
    ...(order ? [`    result = _oa_sort(result, ${order === 'deep' ? 'True' : 'False'})`] : []),
    '    _oa_emit(result)',
    '    return solver, args, result',
  ]
}

function pythonDesign(level: LeetCodeDesignLevel): string[] {
  const name = level.className
  return [
    'def _oa_main():',
    ...pythonLines(2, 'the operations, then their arguments'),
    '    ops = _oa_json.loads(lines[0])',
    '    args = _oa_json.loads(lines[1])',
    `    if not ops or ops[0] != '${name}' or len(ops) != len(args):`,
    `        raise ValueError('the operations must start with ${name} and match the arguments one for one')`,
    `    if '${name}' not in globals():`,
    `        raise NameError('class ${name} is not defined. Keep the class from the starter.')`,
    `    target = ${name}(*args[0])`,
    '    out = [None]',
    '    for op, arg in zip(ops[1:], args[1:]):',
    '        out.append(_oa_norm(getattr(target, op)(*arg)))',
    '    _oa_emit(out)',
    '    return target',
  ]
}

/**
 * `topLevel` is the runner for a pad or HackerRank file: no prelude, since
 * those editors import nothing for you, and the function looked up at the top
 * level. See src/problems/formats.ts.
 */
function pythonRunner(level: LeetCodeLevel, topLevel = false, padClass?: string): string {
  return [
    ...(topLevel ? [] : [PRELUDE_MARK + PY_IMPORTS]),
    'import json as _oa_json',
    'import hashlib as _oa_hashlib',
    '',
    ...PY_JSON_HELPERS,
    '',
    ...pythonEmit(),
    '',
    ...(level.kind === 'design' ? pythonDesign(level) : pythonFunction(level, topLevel, padClass)),
    '',
    // Kept in the namespace rather than freed with the frame: the harness
    // takes it apart node by node, where a long chain freed at once would
    // overflow Pyodide's stack. See _release in harness.py.
    '_oa_keep = _oa_main()',
    '',
  ].join('\n')
}

// ---- the JavaScript runner --------------------------------------------------

/**
 * Value for value what the Python helpers do: integral numbers as they are,
 * other numbers rounded to 5 places with ties to even (Python's `round`),
 * `undefined` as `null`, arrays recursively, and the same sort key.
 */
const JS_HELPERS = [
  '  const _oa_norm = (value) => {',
  '    if (value === undefined) return null',
  "    if (typeof value === 'number') {",
  '      if (!Number.isFinite(value) || Number.isInteger(value)) return Object.is(value, -0) ? 0 : value',
  '      const scaled = value * 1e5',
  '      let rounded = Math.round(scaled)',
  '      if (rounded - scaled === 0.5 && rounded % 2 !== 0) rounded -= 1',
  '      const back = rounded / 1e5',
  '      return Object.is(back, -0) ? 0 : back',
  '    }',
  '    if (Array.isArray(value)) return value.map(_oa_norm)',
  '    return value',
  '  }',
  '  const _oa_key = (value) => JSON.stringify(value)',
  '  const _oa_sort = (value, deep) => {',
  '    if (!Array.isArray(value)) return value',
  '    const items = deep ? value.map((item) => _oa_sort(item, true)) : [...value]',
  '    const keyed = items.map((item) => [_oa_key(item), item])',
  '    keyed.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))',
  '    return keyed.map((pair) => pair[1])',
  '  }',
  '  const _oa_emit = async (value) => {',
  "    const text = _oa_key(value) ?? 'null'",
  '    const raw = new TextEncoder().encode(text)',
  `    if (raw.length <= ${LARGE_ANSWER_BYTES}) return emit(text)`,
  "    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', raw))",
  "    const digest = [...hash].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 16)",
  '    const chars = Array.from(text)',
  `    emit(\`\${chars.slice(0, ${HEAD_CHARS}).join('')} ... \${chars.slice(-${HEAD_CHARS}).join('')}  (\${raw.length} bytes of JSON, sha256 \${digest})\`)`,
  '  }',
]

function jsLines(count: number, what: string): string[] {
  return [
    "  const _oa_lines = TEST_INPUT.split(/\\r?\\n/).filter((line) => line.trim() !== '')",
    `  if (_oa_lines.length !== ${count}) {`,
    `    throw new Error(\`expected ${count} input line${count === 1 ? '' : 's'} (${what}), got \${_oa_lines.length}\`)`,
    '  }',
  ]
}

function jsFunction(level: LeetCodeFunctionLevel): string[] {
  const names = level.params.map((param) => param.name).join(', ')
  const order = level.unordered
  return [
    ...jsLines(level.params.length, `one JSON value per parameter: ${names}`),
    '  const _oa_args = _oa_lines.map((line) => JSON.parse(line))',
    `  if (typeof ${level.name} !== 'function') {`,
    `    throw new Error('${level.name} is not defined. Keep \`var ${level.name} = function (...)\` from the starter.')`,
    '  }',
    `  let _oa_result = ${level.name}(..._oa_args)`,
    ...(level.returns === 'void' ? ['  _oa_result = _oa_args[0]'] : []),
    ...(level.prefix
      ? ['  if (Number.isInteger(_oa_result) && _oa_result >= 0) _oa_result = _oa_args[0].slice(0, _oa_result)']
      : []),
    '  _oa_result = _oa_norm(_oa_result)',
    ...(order ? [`  _oa_result = _oa_sort(_oa_result, ${order === 'deep'})`] : []),
    '  await _oa_emit(_oa_result)',
  ]
}

function jsDesign(level: LeetCodeDesignLevel): string[] {
  const name = level.className
  return [
    ...jsLines(2, 'the operations, then their arguments'),
    '  const _oa_ops = JSON.parse(_oa_lines[0])',
    '  const _oa_args = JSON.parse(_oa_lines[1])',
    `  if (_oa_ops[0] !== '${name}' || _oa_ops.length !== _oa_args.length) {`,
    `    throw new Error('the operations must start with ${name} and match the arguments one for one')`,
    '  }',
    `  if (typeof ${name} !== 'function') throw new Error('${name} is not defined. Keep it from the starter.')`,
    `  const _oa_target = new ${name}(..._oa_args[0])`,
    '  const _oa_out = [null]',
    '  for (let _oa_at = 1; _oa_at < _oa_ops.length; _oa_at += 1) {',
    '    const _oa_method = _oa_target[_oa_ops[_oa_at]]',
    "    if (typeof _oa_method !== 'function') {",
    `      throw new Error(\`\${_oa_ops[_oa_at]} is not a method of ${name}\`)`,
    '    }',
    '    _oa_out.push(_oa_norm(_oa_method.apply(_oa_target, _oa_args[_oa_at])))',
    '  }',
    '  await _oa_emit(_oa_out)',
  ]
}

function jsRunner(level: LeetCodeLevel): string {
  return [
    '// Generated from the problem spec. Sits in one block so its names never clash with yours.',
    '{',
    ...JS_HELPERS,
    ...(level.kind === 'design' ? jsDesign(level) : jsFunction(level)),
    '}',
    '',
  ].join('\n')
}

// ---- runners ----------------------------------------------------------------

/** The generated runner for one level, or nothing for a language without one. */
export function buildRunner(
  spec: LeetCodeSpec,
  language: LanguageId,
  level: number,
  format: RoundFormat = 'leetcode',
  padClass?: string,
): string | undefined {
  const entry = levelSpec(spec, level)
  if (language === 'python') return pythonRunner(entry, format !== 'leetcode', padClass)
  if (language === 'javascript') return jsRunner(entry)
  return undefined
}

/**
 * The `runner` field of a problem in this format: the level 1 runner for each
 * language it ships. It says which languages are judged; `runnerFor` picks the
 * runner a case's level actually needs.
 */
export function leetcodeRunners(
  spec: LeetCodeSpec,
  languages: LanguageId[],
): Partial<Record<LanguageId, string>> {
  const out: Partial<Record<LanguageId, string>> = {}
  for (const language of languages) {
    const runner = buildRunner(spec, language, 1)
    if (runner) out[language] = runner
  }
  return out
}

/**
 * The runner a case at `level` runs under. A problem in the LeetCode format
 * generates one per level, since a level can switch to a different method; any
 * other problem has one hand written runner for every level.
 */
export function runnerFor(problem: Problem, language: LanguageId, level: number): string | undefined {
  const fixed = problem.runner[language]
  if (!problem.leetcode || !fixed) return fixed
  return buildRunner(problem.leetcode, language, level, problem.format, problem.padClass)
}

// ---- judging ----------------------------------------------------------------

function withinTolerance(actual: unknown, expected: unknown, tolerance: number): boolean {
  if (typeof actual === 'number' && typeof expected === 'number') {
    return Math.abs(actual - expected) <= tolerance
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    return (
      actual.length === expected.length &&
      actual.every((item, index) => withinTolerance(item, expected[index], tolerance))
    )
  }
  return JSON.stringify(actual) === JSON.stringify(expected)
}

function trimmed(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\s+$/, '')
}

/**
 * Whether a printed answer matches the expected one. Both are canonical JSON
 * already, so this is a string compare, unless the spec allows a tolerance on
 * numbers, which parses both sides and compares them value by value.
 */
export function sameAnswer(spec: LeetCodeSpec, actual: string, expected: string): boolean {
  const got = trimmed(actual)
  const want = trimmed(expected)
  if (got === want) return true
  if (!spec.tolerance) return false
  try {
    return withinTolerance(JSON.parse(got), JSON.parse(want), spec.tolerance)
  } catch {
    return false
  }
}

// ---- display ----------------------------------------------------------------

export interface CaseParam {
  /** The parameter's name, or null for a design case's raw lines. */
  name: string | null
  value: string
}

/** A case's input as LeetCode prints it: `s = "a3b1"` per parameter. */
export function caseParams(spec: LeetCodeSpec, level: number, input: string): CaseParam[] {
  const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
  const entry = levelSpec(spec, level)
  if (entry.kind === 'function' && lines.length === entry.params.length) {
    return entry.params.map((param, index) => ({ name: param.name, value: lines[index] }))
  }
  return lines.map((value) => ({ name: null, value }))
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character])
}

/** JSON with a space after every comma, the way LeetCode's design examples read. */
function spaced(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(spaced).join(', ')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}: ${spaced(item)}`).join(', ')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

function spacedLine(line: string): string {
  try {
    return spaced(JSON.parse(line))
  } catch {
    return line
  }
}

/** One `Example N:` block, as LeetCode lays it out. */
function exampleHtml(spec: LeetCodeSpec, test: TestCase, number: number): string {
  const entry = levelSpec(spec, test.level)
  const label = (text: string) => `<strong>${text}</strong>`
  const body: string[] = []
  if (entry.kind === 'design') {
    const lines = test.input.split(/\r?\n/).filter((line) => line.trim() !== '')
    body.push(label('Input'), ...lines.map((line) => escape(spacedLine(line))))
    body.push(label('Output'), escape(spacedLine(test.expected)))
    if (test.explanation) body.push('', label('Explanation'), escape(test.explanation))
  } else {
    const params = caseParams(spec, test.level, test.input)
      .map((param) => (param.name ? `${param.name} = ${param.value}` : param.value))
      .join(', ')
    body.push(`${label('Input:')} ${escape(params)}`)
    body.push(`${label('Output:')} ${escape(test.expected)}`)
    if (test.explanation) body.push(`${label('Explanation:')} ${escape(test.explanation)}`)
  }
  // A level with a diagram shows the case's picture above it, as LeetCode does.
  const picture = entry.kind === 'function' ? diagramFor(spec, test.level, test.input) ?? '' : ''
  return (
    `<div class="lc-example"><p><strong class="example">Example ${number}:</strong></p>` +
    picture +
    `<pre class="lc-example-body">${body.join('\n')}</pre></div>`
  )
}

/** Where a statement wants its examples. Without it they go at the end. */
export const EXAMPLES_MARK = '<!-- examples -->'

/**
 * The examples for one level, drawn from its visible cases so the statement
 * can never disagree with the judge. Perf cases are left out.
 */
export function examplesFor(spec: LeetCodeSpec, tests: TestCase[], level: number): string {
  const shown = tests.filter((test) => test.sample && !test.perf && test.level === level)
  return shown.map((test, index) => exampleHtml(spec, test, index + 1)).join('\n')
}

/** A statement with its level's examples dropped in at the mark. */
export function withExamples(html: string, examples: string): string {
  if (!examples) return html.replace(EXAMPLES_MARK, '')
  return html.includes(EXAMPLES_MARK) ? html.replace(EXAMPLES_MARK, () => examples) : `${html}\n${examples}`
}
