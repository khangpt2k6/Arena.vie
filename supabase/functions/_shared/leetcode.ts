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

export interface Generation {
  reference: string
  /** Stdin blocks, deduped and validated against the signature. */
  inputs: string[]
  unordered: boolean
}

export interface ImportedProblem extends ParsedQuestion {
  generated: string[]
  reference: string
  unordered: boolean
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
  const id = /^#?\s*(\d{1,5})(?!\d)/.exec(trimmed)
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
function normalizeNumbers(value: unknown): unknown {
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
  const inputs = splitExamples(question.exampleTestcases ?? '', signature.params.length)
  const outputs = exampleOutputs(question.content)
  // Only trust the statement's answers when they line up one to one.
  const aligned = outputs.length === inputs.length
  const snippet = question.codeSnippets?.find((entry) => entry.langSlug === 'python3')?.code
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
