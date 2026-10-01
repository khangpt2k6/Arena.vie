import { ImportError } from './leetcode.ts'
import type { Fetcher } from './leetcodeApi.ts'

/**
 * One OpenAI-compatible chat call, walked down a list of models. Free models
 * come and go and rate limit hard, so a 4xx/5xx or an answer `accept` rejects
 * moves on to the next one rather than failing the import.
 */

export interface LlmConfig {
  apiKey: string
  baseUrl: string
  models: string[]
}

export interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

const PER_MODEL_MS = 70_000
// Free models are mostly reasoning models, and their thinking counts against
// the same budget, so leave room and ask for a short think.
const MAX_TOKENS = 16_000

export async function chatJson<T>(
  config: LlmConfig,
  messages: ChatMessage[],
  accept: (raw: string) => T,
  deadline: number,
  fetcher: Fetcher = fetch,
  onAttempt?: (model: string) => void,
): Promise<{ value: T; model: string }> {
  const reasons: string[] = []
  const url = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
  for (const model of config.models) {
    const left = deadline - Date.now()
    if (left < 5_000) break
    onAttempt?.(model)
    try {
      const response = await fetcher(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/khangpt2k6/OOP',
          'X-Title': 'Arena.vie',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          max_tokens: MAX_TOKENS,
          reasoning: { effort: 'low' },
        }),
        signal: AbortSignal.timeout(Math.min(left, PER_MODEL_MS)),
      })
      if (!response.ok) {
        reasons.push(`${model}: ${response.status}`)
        continue
      }
      const body = (await response.json()) as { choices?: { message?: { content?: string } }[] }
      return { value: accept(body.choices?.[0]?.message?.content ?? ''), model }
    } catch (error) {
      reasons.push(`${model}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  throw new ImportError(`No model produced usable tests (${reasons.join('; ') || 'out of time'}).`)
}
