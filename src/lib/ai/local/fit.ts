/**
 * Makes a question fit a model that holds a few thousand tokens. The requests
 * are written for models that hold a hundred times as much, so what matters
 * least is left out, and what is left out is named: a model that knows it was
 * not shown a file does not make one up.
 */
import { assistantMessages } from '../../../../supabase/functions/_shared/assistant'
import type { AssistKind, AssistMessage, AssistRequest } from '../../../../supabase/functions/_shared/assistant'
import { readmeFor, stagesIn, tokensIn } from '../small/context'
import type { LocalMessage } from './types'

/** Room for the answer. Small models that write longer mostly repeat themselves. */
export const ANSWER_TOKENS: Record<AssistKind | 'chat', number> = { chat: 1_200, coach: 900, design: 1_500, grade: 900, agent: 1_000 }

const words = (text: string) => new Set((text.toLowerCase().match(/[a-z][a-z0-9+#]{2,}/g) ?? []).filter((word) => !COMMON.has(word)))
const COMMON = new Set('the and for with that this what which how should would could about from into your you are can not problem problems practice give some any show find need want have like please first next good best one two more most'.split(' '))

/** The lines of the catalog a question is about. All of them would fill half the window. */
function catalogFor(catalog: string, asked: string, most = 28): string {
  const wanted = words(asked)
  const lines = catalog.split('\n')
  const scored = lines
    .map((line, at) => {
      const known = words(line)
      return { line, at, score: [...wanted].filter((word) => known.has(word)).length }
    })
    .sort((a, b) => b.score - a.score || a.at - b.at)
  // Nothing matches a question like "where do I start": a few of everything, spread over the list.
  const picked = scored[0]?.score ? scored.filter((entry) => entry.score > 0).slice(0, most) : lines.filter((_, at) => at % Math.ceil(lines.length / most) === 0).map((line, at) => ({ line, at, score: 0 }))
  return picked.map((entry) => entry.line).join('\n')
}

/** The start and the end of a file, cut at whole lines. */
function cut(text: string, tokens: number): string {
  if (tokensIn(text) <= tokens) return text
  const lines = text.split('\n')
  const head: string[] = []
  let left = tokens - 12
  for (const line of lines) {
    left -= tokensIn(`${line}\n`)
    if (left < 0) break
    head.push(line)
  }
  return `${head.join('\n')}\n... (${lines.length - head.length} more lines, not shown)`
}

/** The files in the order they matter, for each kind of question. */
function ranked({ kind, files, messages }: AssistRequest): [string, string][] {
  const asked = messages.filter((message) => message.role === 'user').at(-1)?.content ?? ''
  const entries = Object.entries(files).map(([path, text]): [string, string] => {
    if (kind === 'coach' && path === 'catalog.txt') return [path, catalogFor(text, asked)]
    if (path === 'README.md') return [path, readmeFor(text, stagesIn(asked))]
    return [path, text]
  })
  const first = kind === 'grade' ? ['changes.diff', 'README.md'] : kind === 'coach' ? ['problem.txt', 'my-code.py', 'my-code.js'] : []
  const weight = ([path, text]: [string, string]) => {
    if (first.includes(path)) return 1_000 - first.indexOf(path)
    if (path === 'catalog.txt') return -1
    const named = asked.includes(path) || asked.includes(path.slice(path.lastIndexOf('/') + 1))
    const shared = [...words(asked)].filter((word) => text.toLowerCase().includes(word)).length
    return (named ? 100 : 0) + (path === 'README.md' ? 50 : 0) + Math.min(shared, 20)
  }
  return entries.sort((a, b) => weight(b) - weight(a))
}

/** The conversation from its newest end, starting with something the solver said. */
function newest(messages: AssistMessage[], tokens: number): AssistMessage[] {
  const kept: AssistMessage[] = []
  let left = tokens
  for (const message of [...messages].reverse()) {
    const size = tokensIn(message.content) + 6
    if (kept.length && size > left) break
    kept.unshift(kept.length ? message : { ...message, content: cut(message.content, Math.max(tokens, 200)) })
    left -= size
  }
  while (kept.length > 1 && kept[0].role !== 'user') kept.shift()
  return kept
}

/** What is sent to a model on this computer. Two messages in a row from one side become one: many models insist on turns. */
export function fitted(request: AssistRequest, window: number): LocalMessage[] {
  const kind = request.kind ?? 'chat'
  const bare = assistantMessages({ ...request, files: {}, messages: [] })
  const room = window - ANSWER_TOKENS[kind] - tokensIn(bare.map((message) => message.content ?? '').join('\n')) - 80
  const messages = newest(request.messages, Math.floor(room * 0.4))
  let left = room - messages.reduce((sum, message) => sum + tokensIn(message.content) + 6, 0)
  const files: Record<string, string> = {}
  const missing: string[] = []
  for (const [path, text] of ranked(request)) {
    const size = tokensIn(text) + tokensIn(path) + 12
    if (size <= left) files[path] = text
    // Half of a long file is worth more than none, as long as it is a real part of it.
    else if (left > 400) files[path] = cut(text, Math.min(left - 40, Math.floor(room * 0.6)))
    else missing.push(path)
    if (path in files) left -= tokensIn(files[path]) + tokensIn(path) + 12
  }
  if (missing.length) files['(not shown, there was no room)'] = missing.join('\n')
  const turns: LocalMessage[] = []
  for (const { role, content } of assistantMessages({ ...request, files, messages })) {
    const said = { role: role === 'tool' ? ('user' as const) : role, content: content ?? '' }
    const last = turns.at(-1)
    if (last?.role === said.role) last.content += `\n\n${said.content}`
    else turns.push(said)
  }
  return turns
}
