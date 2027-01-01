/**
 * One way to ask a model on this computer, whichever of them it is. Loaded
 * only when somebody picked one.
 */
import type { AssistRequest } from '../../../../supabase/functions/_shared/assistant'
import type { Generate } from '../small/agent'
import { ANSWER_TOKENS, fitted } from './fit'
import { askProgram } from './programs'
import { rest } from './status'
import { TAB_WINDOW, askTab } from './tab'
import { LocalError } from './types'
import type { LocalAnswer, LocalModel, LocalRequest } from './types'

/** What a round and an answer need. A program that is asked for more takes more memory. */
const WANTED = 12_288
/** With less than this the agent would see the task and no code. */
const SMALLEST = 6_000

export function windowOf(model: LocalModel): number {
  if (model.engine === 'tab') return TAB_WINDOW
  return Math.min(model.holds ?? (model.engine === 'openai' || model.engine === 'llamacpp' ? 8_192 : WANTED), model.limit ?? WANTED, 32_768)
}

/** Engines that can be held to a form while they write. */
const HELD: LocalModel['engine'][] = ['tab', 'llamacpp']

async function ask(model: LocalModel, request: LocalRequest): Promise<LocalAnswer> {
  try {
    return await (model.engine === 'tab' ? askTab(model.id, request) : askProgram(model, request, windowOf(model)))
  } catch (error) {
    if (request.signal?.aborted) throw new DOMException('Stopped', 'AbortError')
    // The line went dead after the first words of an answer.
    if (error instanceof TypeError && model.app) throw new LocalError(`${model.app} stopped in the middle of its answer. Is it still running?`)
    if (!(error instanceof LocalError) || error.kind === 'failed' || error.kind === 'gone') throw error
    if (error.kind === 'silent') throw new LocalError(`${model.app} does not answer. Is it running?`, 'silent')
    throw new LocalError(error.kind === 'refused' ? `${model.app} turns this site away. The settings say how to change that.` : error.message, error.kind)
  } finally {
    rest()
  }
}

/** Chat, coach, design feedback and scorecards. */
export async function askLocal(request: AssistRequest, model: LocalModel, onText?: (text: string) => void, signal?: AbortSignal): Promise<LocalAnswer> {
  const answer = await ask(model, {
    messages: fitted(request, windowOf(model)),
    maxTokens: ANSWER_TOKENS[request.kind ?? 'chat'],
    json: request.kind === 'grade',
    signal,
    onText,
  })
  if (!answer.text) throw new LocalError(`${model.name} sent back nothing. Try again, or pick another model.`)
  return answer
}

/** The same for the agent, which writes its own messages. */
export function generateWith(model: LocalModel): { generate: Generate; window: number; grammar: boolean } {
  const window = windowOf(model)
  if (window < SMALLEST) {
    throw new LocalError(`${model.app ?? 'The engine'} loaded ${model.name} with room for ${window.toLocaleString('en-US')} tokens, and the agent needs ${SMALLEST.toLocaleString('en-US')}. Load it again with a longer context.`)
  }
  return {
    window,
    grammar: HELD.includes(model.engine),
    generate: (messages, options) => ask(model, { messages, ...options }),
  }
}
