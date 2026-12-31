/** What a server call costs and what it used. No Deno in here, so a script can load it. */

export interface Usage {
  input: number
  /** The part of `input` the provider had cached and charges less for. */
  cached: number
  output: number
}

/** Dollars per million tokens, which is the same number in micro dollars per token. From OpenAI's price page, December 2026. */
const PRICES: Record<string, Usage> = {
  'gpt-5.4-mini': { input: 0.75, cached: 0.075, output: 4.5 },
  // It puts every prompt in its cache unasked and bills that at 1.25 times the input price.
  'gpt-6.1-terra': { input: 1.25, cached: 0.05, output: 5 },
}
const FREE: Usage = { input: 0, cached: 0, output: 0 }
/** A model with no price here is charged as a dear one, never as a free one. */
const UNKNOWN: Usage = { input: 3, cached: 3, output: 15 }

function priceOf(model: string): Usage {
  // OpenRouter's free models end in ":free", OpenAI's snapshots in a date.
  if (model.endsWith(':free')) return FREE
  return PRICES[model.replace(/-\d{4}-\d\d-\d\d$/, '')] ?? UNKNOWN
}

/** Micro dollars, rounded up. */
export function cost(model: string, usage: Usage): number {
  const price = priceOf(model)
  return Math.ceil((usage.input - usage.cached) * price.input + usage.cached * price.cached + usage.output * price.output)
}

/** What sending `body` and getting `output` tokens back costs, at three bytes a token, which is on the high side. */
export function estimate(model: string, body: string, output: number): number {
  return cost(model, { input: Math.ceil(new TextEncoder().encode(body).length / 3), cached: 0, output })
}

/**
 * The output tokens to charge for a call that was cut off before it said what
 * it used: about what a fast model writes in that time, and no less than a
 * long step, because the provider can run on for a while without us.
 */
export function cutOutput(ms: number, maxOutput: number): number {
  return Math.min(maxOutput, Math.max(2_000, Math.ceil(ms * 0.3)))
}

interface RawUsage {
  prompt_tokens?: number
  completion_tokens?: number
  prompt_tokens_details?: { cached_tokens?: number } | null
}

export function readUsage(raw: RawUsage | null | undefined): Usage | null {
  if (typeof raw?.prompt_tokens !== 'number' || typeof raw.completion_tokens !== 'number') return null
  return { input: raw.prompt_tokens, cached: raw.prompt_tokens_details?.cached_tokens ?? 0, output: raw.completion_tokens }
}

export interface StreamEnd {
  usage: Usage | null
  finish: string | null
  /** Characters of answer that went past, for a stream that ended before its usage came. */
  chars: number
  /** Why the provider stopped part way. For the log only. */
  error: string | null
  /** The browser hung up. */
  stopped: boolean
}

const BROKE = `data: ${JSON.stringify({ error: { message: 'The model stopped with an error. Try again.' } })}`

/**
 * Passes server-sent events through a line at a time and reads the usage on
 * the way. `done` is called once: at the last event, or when either side hangs
 * up. A provider's own error can name the account, so the browser gets ours.
 */
export function meter(source: ReadableStream<Uint8Array>, done: (end: StreamEnd) => void): ReadableStream<Uint8Array> {
  const reader = source.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  const end: StreamEnd = { usage: null, finish: null, chars: 0, error: null, stopped: false }
  let rest = ''
  let ended = false

  const finish = () => {
    if (ended) return
    ended = true
    done(end)
  }

  const pass = (line: string): string => {
    if (!line.startsWith('data:')) return line
    // The browser hangs up as soon as it reads this, so it is the end for us too.
    if (line.slice(5).trim() === '[DONE]') {
      finish()
      return line
    }
    try {
      const event = JSON.parse(line.slice(5)) as {
        error?: unknown
        usage?: RawUsage | null
        choices?: { finish_reason?: string | null; delta?: { content?: string | null } }[]
      }
      if (event.error) {
        end.error = JSON.stringify(event.error)
        return BROKE
      }
      end.usage = readUsage(event.usage) ?? end.usage
      end.finish = event.choices?.[0]?.finish_reason ?? end.finish
      end.chars += event.choices?.[0]?.delta?.content?.length ?? 0
    } catch {
      /* Not JSON. The browser skips it as well. */
    }
    return line
  }

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        // Until there is a whole line, because a pull that adds nothing is not called again.
        for (;;) {
          const { value, done: over } = await reader.read()
          if (end.stopped) return
          rest += over ? decoder.decode() : decoder.decode(value, { stream: true })
          const cut = over ? rest.length : rest.lastIndexOf('\n') + 1
          const lines = rest.slice(0, cut).split('\n').map(pass).join('\n')
          rest = rest.slice(cut)
          if (lines) controller.enqueue(encoder.encode(lines))
          if (over) {
            finish()
            controller.close()
            return
          }
          if (lines) return
        }
      } catch (error) {
        end.error = String(error)
        finish()
        controller.enqueue(encoder.encode(`\n${BROKE}\n\n`))
        controller.close()
      }
    },
    async cancel(reason) {
      end.stopped = true
      finish()
      await reader.cancel(reason).catch(() => undefined)
    },
  })
}
