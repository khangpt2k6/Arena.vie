import { createClient } from 'npm:@supabase/supabase-js@2'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { routeModels, streams, upstreamBody, validateAssist } from '../_shared/assistant.ts'
import type { AssistRequest } from '../_shared/assistant.ts'
import { VIP_OPEN_TO_ALL } from '../_shared/access.ts'
import { cost, cutOutput, estimate, meter, readUsage } from '../_shared/meter.ts'
import type { Usage } from '../_shared/meter.ts'

/**
 * The assistant for AI-assisted rounds and Ask Owl, on the server's key.
 *
 * Pipes the upstream answer straight through, so the browser parses one
 * format whichever path it took: server-sent events for chat and design
 * feedback, one JSON completion for agent steps and scorecards. Models are
 * tried in order and the first one that answers is piped back; a model that
 * is rate limited or gone just moves the call to the next.
 *
 * Every call is charged to the account before a model is asked, at the most
 * it could cost, and corrected afterwards to what it used (ai_reserve and
 * ai_settle in the ai_usage migration). What a provider says when it fails
 * can name the account behind the key, so it goes to the log and the browser
 * gets a plain message.
 *
 * Secrets: LLM_API_KEY (required), LLM_BASE_URL (OpenAI compatible, defaults
 * to OpenRouter). On OpenAI each kind is routed to its own models (see
 * MODEL_ROUTES), and ASSIST_ROUTES, e.g. {"grade":["gpt-5.4-mini"]}, overrides
 * a kind. Other endpoints use ASSIST_MODELS (comma separated, falls back to
 * LLM_MODELS) for everything.
 */

declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Expose-Headers': 'x-model, x-call-id, retry-after',
}

const DEFAULT_MODELS =
  'qwen/qwen3.8-27b:free,z-ai/glm-5.2:free,nvidia/nemotron-3-ultra-550b-a55b:free,poolside/laguna-s-2.1:free'
// How long a model gets to start answering. Once it streams, it may take longer.
// A whole agent step or scorecard arrives at once, so those get longer.
const FIRST_BYTE_MS = 30_000
const WHOLE_ANSWER_MS = 90_000
// Supabase gives up on us after 150 s of silence, so all the models together get less.
const ALL_MODELS_MS = 135_000
// How long the database gets to answer.
const DATABASE_MS = 10_000
// The wait before each try to tell it what a call cost.
const SETTLE_WAITS_MS = [0, 2_000, 8_000, 20_000]
// Everything ASSIST_LIMITS allows fits in this.
const BODY_BYTES = 1_000_000

const AWAY = 'The assistant is not available right now. Try again in a minute.'
const OWN_KEY = 'Your own key still works: add it in the assistant settings.'
/** What to say for each code ai_reserve refuses with. */
const REFUSED: Record<string, string> = {
  minute: 'That is a lot of calls in one minute. Wait a moment and send again.',
  day: `You have used today's AI allowance. It resets at midnight UTC. ${OWN_KEY}`,
  site: `The site has used its AI budget for today. It resets at midnight UTC. ${OWN_KEY}`,
  account: 'Sign in with an account to use the assistant.',
  off: `The server assistant is switched off for now. ${OWN_KEY}`,
}

/**
 * The models to try, in order. On OpenAI each kind of request has its own
 * route (MODEL_ROUTES, or ASSIST_ROUTES to override it); anywhere else the
 * one ASSIST_MODELS list serves every kind, since route ids are OpenAI's.
 */
function pickModels(baseUrl: string, request: AssistRequest): string[] {
  if (/api\.openai\.com/i.test(baseUrl)) {
    let overrides: Partial<Record<string, string[]>> | undefined
    try {
      overrides = JSON.parse(Deno.env.get('ASSIST_ROUTES') || '{}')
    } catch {
      overrides = undefined
    }
    return routeModels(request, overrides)
  }
  return (Deno.env.get('ASSIST_MODELS') || Deno.env.get('LLM_MODELS') || DEFAULT_MODELS)
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean)
}

function fail(status: number, message: string, more: Record<string, unknown> = {}, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ error: message, ...more }), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', ...headers },
  })
}

/** One JSON line, so the log can be searched by field. Never a prompt or an answer. */
function log(event: string, fields: Record<string, unknown>): void {
  console.log(JSON.stringify({ event, ...fields }))
}

/** Something of ours is down. The log says what, the browser only that it is. */
function away(what: string, message?: string): Response {
  log('unavailable', { what, message })
  return fail(503, AWAY)
}

/**
 * Corrects a charge, in the background. Tried more than once, because a charge
 * nobody corrects stays at the most the call could cost, and a few of those
 * use up an account's day.
 */
function correct(db: SupabaseClient, call: string, micros: number, trace: Record<string, unknown>): void {
  const write = async () => {
    let why: string | undefined
    for (const wait of SETTLE_WAITS_MS) {
      await new Promise((resolve) => setTimeout(resolve, wait))
      const { data, error } = await db
        .rpc('ai_settle', { p_call: call, p_micros: micros, p_trace: trace })
        .abortSignal(AbortSignal.timeout(DATABASE_MS))
      if (data) return
      why = error?.message
    }
    // No error means no such call, so there was no charge to correct.
    if (why) log('settle_failed', { call, micros, why })
  }
  EdgeRuntime.waitUntil(write())
}

/** The id of a signed in account, not an anonymous room seat. Otherwise what to answer the caller. */
async function checkCaller(req: Request, url: string, db: SupabaseClient): Promise<string | Response> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data, error } = await db.auth.getUser(token)
  // The auth server being down does not mean the caller is signed out.
  if (error?.name === 'AuthRetryableFetchError') return away('auth', error.message)
  if (!data.user) return fail(401, 'Sign in to use the assistant.')
  if (data.user.is_anonymous) return fail(401, 'Sign in with an account to use the assistant.')
  // Every AI feature is VIP, except during the free trial. Asked as the
  // caller, so an admin counts too.
  if (!VIP_OPEN_TO_ALL) {
    const asCaller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    })
    const { data: plan, error: noPlan } = await asCaller.rpc('my_plan')
    if (noPlan) return away('my_plan', noPlan.message)
    if (!(plan as { vip?: boolean } | null)?.vip) return fail(401, 'The AI assistant is part of VIP.')
  }
  return data.user.id
}

/** The body as text, or null past the limit. Counted as it arrives, because the length header is only a claim. */
async function readBody(req: Request): Promise<string | null> {
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  for await (const chunk of req.body ?? []) {
    size += chunk.length
    if (size > BODY_BYTES) return null
    text += decoder.decode(chunk, { stream: true })
  }
  return text + decoder.decode()
}

Deno.serve(async (req) => {
  const started = Date.now()
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return fail(405, 'POST only.')

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const apiKey = Deno.env.get('LLM_API_KEY')
  // Without the first two nobody can be identified or counted, so nothing may be spent.
  if (!url || !serviceKey || !apiKey) return fail(503, `The server assistant is not set up. ${OWN_KEY}`)
  const db = createClient(url, serviceKey, { auth: { persistSession: false } })

  const user = await checkCaller(req, url, db)
  if (typeof user !== 'string') return user

  const text = await readBody(req)
  if (text === null) return fail(413, 'The request is too large. Share fewer files.')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return fail(400, 'The request is not JSON.')
  }
  const request = validateAssist(body)
  if (typeof request === 'string') return fail(400, request)

  const kind = request.kind ?? 'chat'
  const baseUrl = (Deno.env.get('LLM_BASE_URL') || 'https://openrouter.ai/api/v1').replace(/\/+$/, '')
  const plans = pickModels(baseUrl, request).map((model) => {
    const shape = upstreamBody(baseUrl, model, request)
    // Without this a stream never says what it used.
    if (shape.stream) shape.stream_options = { include_usage: true }
    return { model, body: JSON.stringify(shape), maxOutput: Number(shape.max_completion_tokens ?? shape.max_tokens) }
  })
  if (!plans.length) return fail(503, `The server assistant is not set up. ${OWN_KEY}`)

  const call = crypto.randomUUID()
  const most = Math.max(1, ...plans.map((plan) => estimate(plan.model, plan.body, plan.maxOutput)))
  const { data: held, error } = await db
    .rpc('ai_reserve', { p_user: user, p_kind: kind, p_micros: most, p_slug: request.slug ?? null, p_call: call })
    .abortSignal(AbortSignal.timeout(DATABASE_MS))
  // No answer from the database means no call, or an outage would be a free for all.
  if (error || !held) {
    // The charge may still land after we stopped waiting, for a call nobody makes.
    correct(db, call, 0, { status: 'failed' })
    return away('ai_reserve', error?.message)
  }
  const { ok, code, reset_at: resetAt } = held as { ok: boolean; code: string; reset_at?: string }
  if (!ok) {
    const headers: Record<string, string> = {}
    if (resetAt) headers['Retry-After'] = String(Math.max(1, Math.ceil((Date.parse(resetAt) - Date.now()) / 1000)))
    return fail(code === 'off' ? 503 : code === 'account' ? 401 : 429, REFUSED[code] ?? AWAY, { code, resetAt }, headers)
  }

  /** Corrects the charge and writes the trace, after the answer is on its way. */
  const settle = (micros: number, trace: Record<string, unknown>, usage?: Usage | null) => {
    const row = {
      ...trace,
      total_ms: Date.now() - started,
      input_tokens: usage?.input,
      cached_tokens: usage?.cached,
      output_tokens: usage?.output,
    }
    log('ai_call', { call, kind, micros, ...row })
    correct(db, call, micros, row)
  }

  const reply = { ...CORS, 'x-call-id': call }
  // What earlier models cost before they were cut off.
  let spent = 0
  let attempts = 0
  for (const { model, body: sent, maxOutput } of plans) {
    const left = ALL_MODELS_MS - (Date.now() - started)
    if (left < 5_000 || req.signal.aborted) break
    attempts += 1
    const asked = Date.now()
    const failed = (why: string) => log('upstream_failed', { call, model, why: why.slice(0, 500) })
    const controller = new AbortController()
    const stop = () => controller.abort()
    const timer = setTimeout(stop, Math.min(left, streams(request) ? FIRST_BYTE_MS : WHOLE_ANSWER_MS))
    // The browser hanging up stops the model too, once Supabase says so.
    // Today that is when an answer fails to send, so a whole step runs on.
    req.signal.addEventListener('abort', stop)
    let billed = false
    try {
      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/khangpt2k6/OOP',
          'X-Title': 'Arena.vie',
        },
        body: sent,
        signal: controller.signal,
      })
      if (!upstream.ok || !upstream.body) {
        failed(`${upstream.status} ${await upstream.text().catch(() => '')}`)
        continue
      }
      billed = true
      const trace = { model, attempts, first_byte_ms: Date.now() - started }
      if (!streams(request)) {
        // Read before the timer is cleared, so a hung model falls through to the next.
        const whole = await upstream.text()
        const answer = JSON.parse(whole)
        const usage = readUsage(answer.usage)
        // OpenRouter can send an error with a 200.
        if (!answer.choices?.length) {
          if (usage) spent += cost(model, usage)
          failed(whole)
          continue
        }
        settle(spent + (usage ? cost(model, usage) : estimate(model, sent, maxOutput)), { ...trace, finish_reason: answer.choices[0].finish_reason, status: 'ok' }, usage)
        return new Response(whole, { headers: { ...reply, 'Content-Type': 'application/json', 'x-model': model } })
      }
      const metered = meter(upstream.body, (end) => {
        if (end.error) failed(end.error)
        const output = Math.max(Math.ceil(end.chars / 3), cutOutput(Date.now() - asked, maxOutput))
        settle(
          spent + (end.usage ? cost(model, end.usage) : estimate(model, sent, output)),
          { ...trace, finish_reason: end.finish, status: end.error ? 'failed' : end.stopped ? 'stopped' : 'ok' },
          end.usage,
        )
      })
      return new Response(metered, {
        headers: { ...reply, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'x-model': model },
      })
    } catch (caught) {
      // It may have been working when it was cut off, and the provider bills for that.
      if (billed || controller.signal.aborted) spent += estimate(model, sent, cutOutput(Date.now() - asked, maxOutput))
      failed(caught instanceof Error ? caught.message : String(caught))
    } finally {
      clearTimeout(timer)
      req.signal.removeEventListener('abort', stop)
    }
  }
  settle(spent, { attempts, status: req.signal.aborted ? 'stopped' : 'failed' })
  return fail(502, 'No model answered. Try again in a minute, or add your own key in the assistant settings.', { call }, { 'x-call-id': call })
})
