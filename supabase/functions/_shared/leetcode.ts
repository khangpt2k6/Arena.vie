/**
 * The pure half of the LeetCode import, shared by the edge function (Deno)
 * and the browser. Nothing in here touches the network or a runtime global,
 * which is what lets both sides import it and tsx test it.
 */

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface Param {
  name: string
  type: string
}

export interface Signature {
  name: string
  params: Param[]
  /** A LeetCode type string, or 'void' for a method that edits its first argument. */
  returns: string
}

/** The `question` object LeetCode's GraphQL hands back. */
export interface RawQuestion {
  questionFrontendId: string
  title: string
  titleSlug: string
  difficulty: string
  isPaidOnly: boolean
  content: string | null
  exampleTestcases: string | null
  metaData: string | null
  codeSnippets: { langSlug: string; code: string }[] | null
}

export interface Example {
  /** Stdin block: one JSON value per line, in parameter order. */
  input: string
  /** Canonical JSON from the statement, or null when it could not be read. */
  expected: string | null
}

export interface ParsedQuestion {
  frontendId: string
  slug: string
  title: string
  difficulty: Difficulty
  /** Light markdown for `renderStatement`. */
  statement: string
  starter: string
  signature: Signature
  examples: Example[]
}

/**
 * How much of a list answer may come back in any order. 'outer' is the list
 * itself (subsets, permutations); 'deep' is every nested list too (group
 * anagrams). Sorting deeper than the problem allows would let wrong answers
 * pass, so the two are kept apart.
 */
export type Unordered = false | 'outer' | 'deep'

export interface Generation {
  reference: string
  /** Stdin blocks, deduped and validated against the signature. */
  inputs: string[]
  unordered: Unordered
}

export interface ImportedProblem extends ParsedQuestion {
  generated: string[]
  reference: string
  unordered: Unordered
  harness: string
  model: string
}

export type ImportRequest =
  | { query: string; refresh?: boolean }
  | { random: true; difficulty?: 'EASY' | 'MEDIUM' | 'HARD'; refresh?: boolean }

export type ImportStep = 'resolve' | 'fetch' | 'parse' | 'cache' | 'generate'

export type ImportEvent =
  | { step: ImportStep; status: 'start' | 'done'; detail?: string }
  | { step: 'result'; problem: ImportedProblem }
  | { step: 'error'; message: string }

/** A failure worth showing the user as is. Anything else is a bug. */
export class ImportError extends Error {}

// ---- the query --------------------------------------------------------------

export type Query = { kind: 'id'; id: string } | { kind: 'slug'; slug: string }

/** "1072", "#1072", "1072 - LeetCode", a problem URL, or a bare slug. */
export function parseQuery(text: string): Query | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  const fromUrl = /leetcode\.(?:com|cn)\/problems\/([a-z0-9-]+)/i.exec(trimmed)
  if (fromUrl) return { kind: 'slug', slug: fromUrl[1].toLowerCase() }
  // An id ends the text or is followed by a space or a dot, so 3sum and
  // 01-matrix stay slugs.
  const id = /^#?\s*(\d{1,5})(?=$|[\s.])/.exec(trimmed)
  if (id) return { kind: 'id', id: String(Number(id[1])) }
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(trimmed)) return { kind: 'slug', slug: trimmed.toLowerCase() }
  return null
}

// ---- the signature ----------------------------------------------------------

const SCALARS = new Set(['integer', 'long', 'double', 'float', 'boolean', 'string', 'character'])

/** Scalars, and arrays or lists of them to any depth. Nothing with a pointer in it. */
export function isSupportedType(type: string): boolean {
  let rest = type.trim()
  for (;;) {
    if (rest.endsWith('[]')) {
      rest = rest.slice(0, -2).trim()
      continue
    }
    const list = /^list<(.+)>$/.exec(rest)
    if (list) {
      rest = list[1].trim()
      continue
    }
    return SCALARS.has(rest)
  }
}

interface MetaData {
  name?: unknown
  params?: { name?: unknown; type?: unknown }[]
  return?: { type?: unknown }
  classname?: unknown
  systemdesign?: unknown
}

export function parseSignature(metaData: string): Signature {
  let meta: MetaData
  try {
    meta = JSON.parse(metaData) as MetaData
  } catch {
    throw new ImportError('LeetCode sent metadata this importer cannot read.')
  }
  if (meta.classname || meta.systemdesign) {
    throw new ImportError('Design problems (a class with several methods) are not supported yet.')
  }
  if (typeof meta.name !== 'string' || !Array.isArray(meta.params)) {
    throw new ImportError('LeetCode sent metadata this importer cannot read.')
  }
  const params = meta.params.map((param) => ({ name: String(param.name), type: String(param.type) }))
  const returns = String(meta.return?.type ?? 'void')
  const types = [...params.map((param) => param.type), ...(returns === 'void' ? [] : [returns])]
  const bad = types.find((type) => !isSupportedType(type))
  if (bad) throw new ImportError(`Problems that use ${bad} are not supported yet.`)
  if (returns === 'void' && params.length === 0) {
    throw new ImportError('This problem returns nothing and takes nothing, so there is nothing to judge.')
  }
  return { name: meta.name, params, returns }
}

// ---- examples ---------------------------------------------------------------

/** LeetCode's `exampleTestcases` is every argument on its own line, examples back to back. */
export function splitExamples(testcases: string, paramCount: number): string[] {
  const lines = testcases
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => line.trim() !== '')
  if (paramCount <= 0 || lines.length === 0 || lines.length % paramCount !== 0) return []
  const out: string[] = []
  for (let index = 0; index < lines.length; index += paramCount) {
    out.push(lines.slice(index, index + paramCount).join('\n'))
  }
  return out
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

export function decodeEntities(text: string): string {
  return text
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, name: string) => {
      if (name.startsWith('#')) {
        const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
        return Number.isFinite(code) ? String.fromCodePoint(code) : all
      }
      return ENTITIES[name.toLowerCase()] ?? all
    })
    .replace(/ /g, ' ')
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, '')
}

export function htmlToText(html: string): string {
  const broken = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|pre|li|h\d)>/gi, '\n')
  return decodeEntities(stripTags(broken))
}

/** Rounds like the harness does, so both sides of a comparison agree on floats. */
export function normalizeNumbers(value: unknown): unknown {
  if (typeof value === 'number') {
    const rounded = Math.round(value * 1e5) / 1e5
    return Object.is(rounded, -0) ? 0 : rounded
  }
  if (Array.isArray(value)) return value.map(normalizeNumbers)
  return value
}

/** The statement's spelling of an answer, compacted the way the harness prints it. */
export function canonicalJson(text: string): string | null {
  try {
    return JSON.stringify(normalizeNumbers(JSON.parse(text.trim())))
  } catch {
    return null
  }
}

export function exampleOutputs(content: string): (string | null)[] {
  const text = htmlToText(content)
  return [...text.matchAll(/Output:[ \t]*([^\n]*)/g)].map((match) => canonicalJson(match[1]))
}

// ---- the statement ----------------------------------------------------------

/**
 * LeetCode HTML to the light markdown `renderStatement` reads. The room
 * escapes every statement, so the only way formatting survives is as marks.
 */
export function htmlToMarkdown(html: string): string {
  const fences: string[] = []
  let text = html.replace(/\r\n/g, '\n')
  // A <pre> is verbatim. Pull it out before anything else can touch its text.
  text = text.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_all, body: string) => {
    const inner = body.replace(/<\/?(strong|b)(\s[^>]*)?>/gi, '').replace(/<br\s*\/?>/gi, '\n')
    fences.push(decodeEntities(stripTags(inner)).trim())
    return `\n\n\u0000${fences.length - 1}\u0000\n\n`
  })
  text = text
    .replace(/<img[^>]*>/gi, '')
    .replace(/<sup>([\s\S]*?)<\/sup>/gi, '^$1')
    .replace(/<\/?(strong|b)(\s[^>]*)?>/gi, '**')
    .replace(/<\/?(em|i)(\s[^>]*)?>/gi, '*')
    .replace(/<\/?code[^>]*>/gi, '`')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/li>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|ul|ol|h\d)>/gi, '\n\n')
  text = decodeEntities(stripTags(text))
  text = text.replace(/\u0000(\d+)\u0000/g, (_all, index: string) => '```\n' + fences[Number(index)] + '\n```')
  return text
    .split('\n')
    .map((line) => line.replace(/\s+$/, '').replace(/^\s+(?=- )/, ''))
    .join('\n')
    .replace(/\*\*\s*\*\*/g, '')
    // The whitespace between two <li> tags would otherwise split one list into many.
    .replace(/(^- .*)\n\n+(?=- )/gm, '$1\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// ---- the question -----------------------------------------------------------

function toDifficulty(text: string): Difficulty {
  return text === 'Easy' || text === 'Hard' ? text : 'Medium'
}

function fallbackStarter(signature: Signature): string {
  const args = ['self', ...signature.params.map((param) => param.name)].join(', ')
  return `class Solution:\n    def ${signature.name}(${args}):\n        pass\n`
}

export function parseQuestion(question: RawQuestion): ParsedQuestion {
  if (question.isPaidOnly) throw new ImportError('That problem is for LeetCode Premium only.')
  if (!question.content || !question.metaData) {
    throw new ImportError('LeetCode did not send the statement for that problem.')
  }
  const signature = parseSignature(question.metaData)
  const snippet = question.codeSnippets?.find((entry) => entry.langSlug === 'python3')?.code
  // "The isBadVersion API is already defined for you": the judge supplies a
  // hidden function this importer cannot write.
  if (snippet && /is (?:already )?defined for you/i.test(snippet)) {
    throw new ImportError('Interactive problems (they call a hidden API) are not supported yet.')
  }
  // "Output: 2, nums = [1,2,_]": the judge also reads the edited input, which
  // grading the return value alone would never check.
  if (/Output:[ \t]*[^\n]*,\s*[A-Za-z_]\w*\s*=/.test(htmlToText(question.content))) {
    throw new ImportError('Problems judged by editing the input in place are not supported yet.')
  }
  const inputs = splitExamples(question.exampleTestcases ?? '', signature.params.length)
  const outputs = exampleOutputs(question.content)
  // Only trust the statement's answers when they line up one to one.
  const aligned = outputs.length === inputs.length
  return {
    frontendId: question.questionFrontendId,
    slug: question.titleSlug,
    title: question.title,
    difficulty: toDifficulty(question.difficulty),
    statement: htmlToMarkdown(question.content),
    starter: snippet ?? fallbackStarter(signature),
    signature,
    examples: inputs.map((input, index) => ({ input, expected: aligned ? outputs[index] : null })),
  }
}

// ---- the harness ------------------------------------------------------------

export const SOLUTION_MARK = '# @@SOLUTION@@'
export const MAX_GENERATED = 20
export const MAX_INPUT_CHARS = 20000

/**
 * What LeetCode's own Python has in scope, as one line, with the builtins
 * last so `pow` is not math's two argument one. The practice track's
 * LeetCode format (src/problems/leetcode.ts) runs the same line before the
 * solver's file, so both judges accept the same code.
 */
export const PY_IMPORTS =
  'from typing import *; from collections import *; from heapq import *; from bisect import *; ' +
  'from itertools import *; from functools import *; from math import *; ' +
  'import collections, heapq, bisect, itertools, functools, math, string, re; from builtins import *'

/**
 * How a Python answer becomes canonical JSON: floats rounded to 5 places and
 * printed as ints when integral, tuples as lists, compact separators, and an
 * optional sort for answers that may come back in any order. Shared by the
 * import harness below and the practice track's generated runners, and
 * matched value for value by the JavaScript runner there.
 */
export const PY_JSON_HELPERS = [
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

/**
 * One line, so tracebacks shift by one. It takes stdin and the judged stdout
 * before the candidate's file runs, points stdout at stderr (run_io's debug
 * channel) and renames the module, so a top level print, a `__main__` test
 * block or a stray input() never reaches the judged line. Then what
 * LeetCode's own Python has in scope, with the builtins last so `pow` is
 * not math's two argument one.
 */
const PRELUDE =
  'import sys as _oa_sys; _oa_stdin = _oa_sys.stdin.read(); _oa_judged = _oa_sys.stdout; ' +
  '_oa_sys.stdout = _oa_sys.stderr; __name__ = "_oa_solution"; ' +
  PY_IMPORTS

export function toUnordered(value: unknown): Unordered {
  if (value === 'deep') return 'deep'
  return value === 'outer' || value === true ? 'outer' : false
}

/**
 * A stdin driver around the candidate's `class Solution`. Each input line is
 * one argument as JSON; the result goes out as one compact JSON line on the
 * stdout the prelude kept aside.
 */
export function buildHarness(signature: Signature, unordered: Unordered | boolean): string {
  const mutates = signature.returns === 'void'
  const order = toUnordered(unordered)
  return [
    PRELUDE,
    SOLUTION_MARK,
    '',
    'import json as _oa_json',
    '',
    ...PY_JSON_HELPERS,
    '',
    'def _oa_main():',
    '    lines = [line for line in _oa_stdin.splitlines() if line.strip()]',
    '    args = [_oa_json.loads(line) for line in lines]',
    `    result = Solution().${signature.name}(*args)`,
    ...(mutates ? ['    result = args[0]'] : []),
    '    result = _oa_norm(result)',
    ...(order ? [`    result = _oa_sort(result, ${order === 'deep' ? 'True' : 'False'})`] : []),
    '    print(_oa_key(result), file=_oa_judged)',
    '',
    '_oa_main()',
    '',
  ].join('\n')
}

export function sortValue(value: unknown, deep: boolean): unknown {
  if (!Array.isArray(value)) return value
  const items = deep ? value.map((item) => sortValue(item, true)) : value
  return [...items].sort((a, b) => {
    const left = JSON.stringify(a)
    const right = JSON.stringify(b)
    return left < right ? -1 : left > right ? 1 : 0
  })
}

/** A statement's answer in the order the harness prints, so the two compare equal. */
export function orderAnswer(canonical: string, unordered: Unordered): string {
  if (!unordered) return canonical
  try {
    return JSON.stringify(sortValue(JSON.parse(canonical), unordered === 'deep'))
  } catch {
    return canonical
  }
}

/** A cached problem with today's harness, whatever version generated it. */
export function refreshHarness(problem: ImportedProblem): ImportedProblem {
  const unordered = toUnordered(problem.unordered)
  return { ...problem, unordered, harness: buildHarness(problem.signature, unordered) }
}

/** Why this caller may not import, or null. Every candidate is anonymous. */
export function rejectCaller(user: { is_anonymous?: boolean } | null): string | null {
  if (!user) return 'Sign in to import.'
  if (user.is_anonymous) return 'Sign in with an account to import.'
  return null
}

/**
 * The request behind Retry and Regenerate. Once a spin has landed, both are
 * about that problem rather than a new spin; only Regenerate skips the cache.
 */
export function retryRequest(last: ImportRequest, landed: { slug: string } | null, regenerate: boolean): ImportRequest {
  const base: ImportRequest = landed
    ? { query: landed.slug }
    : 'random' in last
      ? { random: true, ...(last.difficulty ? { difficulty: last.difficulty } : {}) }
      : { query: last.query }
  return regenerate ? { ...base, refresh: true } : base
}

/**
 * The program that actually runs. No harness (a problem typed by hand) means
 * the file runs as written. A function replacer, so a `$&` in the candidate's
 * code stays literal.
 */
export function applyHarness(harness: string | null | undefined, source: string): string {
  return harness?.includes(SOLUTION_MARK) ? harness.replace(SOLUTION_MARK, () => source) : source
}

// ---- the model --------------------------------------------------------------

function matchesType(value: unknown, type: string): boolean {
  const rest = type.trim()
  if (rest.endsWith('[]')) {
    return Array.isArray(value) && value.every((item) => matchesType(item, rest.slice(0, -2)))
  }
  const list = /^list<(.+)>$/.exec(rest)
  if (list) return Array.isArray(value) && value.every((item) => matchesType(item, list[1]))
  switch (rest) {
    case 'integer':
    case 'long':
      return typeof value === 'number' && Number.isInteger(value)
    case 'double':
    case 'float':
      return typeof value === 'number'
    case 'boolean':
      return typeof value === 'boolean'
    case 'string':
      return typeof value === 'string'
    case 'character':
      return typeof value === 'string' && value.length === 1
    default:
      return false
  }
}

/** One argument as a stdin line. Models send values or their JSON spelling; take both. */
function toLine(value: unknown, type: string): string | null {
  const base = type.trim()
  if ((base === 'string' || base === 'character') && typeof value === 'string') {
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      try {
        const inner: unknown = JSON.parse(value)
        if (typeof inner === 'string' && matchesType(inner, base)) return JSON.stringify(inner)
      } catch {
        // Not a JSON spelling after all. Fall through to the literal value.
      }
    }
    return matchesType(value, base) ? JSON.stringify(value) : null
  }
  let parsed = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      return null
    }
  }
  return matchesType(parsed, base) ? JSON.stringify(parsed) : null
}

function toStdin(entry: unknown, signature: Signature): string | null {
  if (!Array.isArray(entry) || entry.length !== signature.params.length) return null
  const lines: string[] = []
  for (const [index, value] of entry.entries()) {
    const line = toLine(value, signature.params[index].type)
    if (line === null) return null
    lines.push(line)
  }
  return lines.join('\n')
}

function stripFence(code: string): string {
  return code
    .trim()
    .replace(/^```[a-z0-9]*\n/i, '')
    .replace(/\n?```$/, '')
    .trim()
}

export function parseGeneration(raw: string, signature: Signature): Generation {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) throw new ImportError('The model did not answer with JSON.')
  let data: { reference?: unknown; inputs?: unknown; unordered?: unknown }
  try {
    data = JSON.parse(raw.slice(start, end + 1)) as typeof data
  } catch {
    throw new ImportError('The model did not answer with JSON.')
  }
  const reference = typeof data.reference === 'string' ? stripFence(data.reference) : ''
  if (!/class\s+Solution\b/.test(reference)) throw new ImportError('The model did not write a Solution class.')

  const seen = new Set<string>()
  const inputs: string[] = []
  for (const entry of Array.isArray(data.inputs) ? data.inputs : []) {
    const block = toStdin(entry, signature)
    if (!block || block.length > MAX_INPUT_CHARS || seen.has(block)) continue
    seen.add(block)
    inputs.push(block)
    if (inputs.length >= MAX_GENERATED) break
  }
  if (!inputs.length) throw new ImportError('The model wrote no usable inputs.')
  return { reference, inputs, unordered: toUnordered(data.unordered) }
}

export function generationMessages(question: ParsedQuestion): { role: 'system' | 'user'; content: string }[] {
  const params = question.signature.params.map((param) => `${param.name}: ${param.type}`).join(', ')
  const examples = question.examples
    .map((example, index) => `Example ${index + 1} input (one JSON value per parameter, in order):\n${example.input}`)
    .join('\n\n')
  return [
    {
      role: 'system',
      content:
        'You write correct, efficient Python 3 reference solutions and varied test inputs for LeetCode problems. ' +
        'Reply with one JSON object and nothing else.',
    },
    {
      role: 'user',
      content: [
        `Problem ${question.frontendId}. ${question.title}`,
        '',
        question.statement,
        '',
        `Method: ${question.signature.name}(${params}) -> ${question.signature.returns}`,
        '',
        'Starter code:',
        question.starter,
        '',
        examples,
        '',
        'Reply with JSON of exactly this shape:',
        '{"reference": "<complete Python 3 code defining class Solution with the method above>", ' +
          '"inputs": [[<one JSON value per parameter, in order>], ...], ' +
          '"unordered": <false if order matters; "outer" if the returned list may be in any order; ' +
          '"deep" if the nested lists may be in any order too>}',
        '',
        'Rules for inputs:',
        '- Give 15 inputs. Each is an array with exactly one JSON value per parameter.',
        '- Stay inside the stated constraints.',
        '- Mix edge cases (smallest sizes, duplicates, extremes) with a few medium sized cases.',
        '- Keep each input under 300 characters of JSON.',
        '- Do not repeat the examples.',
      ].join('\n'),
    },
  ]
}

export function assembleProblem(question: ParsedQuestion, generation: Generation, model: string): ImportedProblem {
  return {
    ...question,
    generated: generation.inputs,
    reference: generation.reference,
    unordered: generation.unordered,
    harness: buildHarness(question.signature, generation.unordered),
    model,
  }
}
