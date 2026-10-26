import { createClient } from 'npm:@supabase/supabase-js@2'
import { assistantMessages, validateAssist } from '../_shared/assistant.ts'

/**
 * The assistant for AI-assisted rounds, on the server's key.
 *
 * Streams the upstream server-sent events straight through, so the browser
 * parses one format whichever path it took. Models are tried in order and the
 * first one that answers is piped back; a free model that is rate limited or
 * gone just moves the call to the next.
 *
 * Secrets: LLM_API_KEY (required), LLM_BASE_URL (OpenAI compatible, defaults
 * to OpenRouter), ASSIST_MODELS (comma separated, falls back to LLM_MODELS).
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Expose-Headers': 'x-model',
}

const DEFAULT_MODELS =
  'qwen/qwen3.8-27b:free,z-ai/glm-5.2:free,nvidia/nemotron-3-ultra-550b-a55b:free,poolside/laguna-s-2.1:free'
// How long a model gets to start answering. Once it streams, it may take longer.
const FIRST_BYTE_MS = 30_000
const MAX_TOKENS = 4_000

function fail(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

/** A signed in account, not an anonymous room seat. Null when served without credentials. */
async function rejectCaller(req: Request): Promise<string | null> {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  const client = createClient(url, key, { auth: { persistSession: false } })
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data } = await client.auth.getUser(token)
  if (!data.user) return 'Sign in to use the assistant.'
  if (data.user.is_anonymous) return 'Sign in with an account to use the assistant.'
  // The AI round is a VIP track. Asked as the caller, so an admin counts too.
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (anonKey) {
    const asCaller = createClient(url, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    })
    const { data: plan } = await asCaller.rpc('my_plan')
    if (!(plan as { vip?: boolean } | null)?.vip) return 'The AI round is part of VIP.'
  }
  return null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return fail(405, 'POST only.')

  const rejected = await rejectCaller(req)
  if (rejected) return fail(401, rejected)

  const apiKey = Deno.env.get('LLM_API_KEY')
  if (!apiKey) return fail(503, 'The server has no LLM_API_KEY set. Add your own key in the assistant settings.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return fail(400, 'The request is not JSON.')
  }
  const request = validateAssist(body)
  if (typeof request === 'string') return fail(400, request)

  const baseUrl = (Deno.env.get('LLM_BASE_URL') || 'https://openrouter.ai/api/v1').replace(/\/+$/, '')
  const models = (Deno.env.get('ASSIST_MODELS') || Deno.env.get('LLM_MODELS') || DEFAULT_MODELS)
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean)

  const reasons: string[] = []
  for (const model of models) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FIRST_BYTE_MS)
    try {
      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/khangpt2k6/OOP',
          'X-Title': 'Arena.vie',
        },
        body: JSON.stringify({
          model,
          messages: assistantMessages(request),
          stream: true,
          temperature: 0.2,
          max_tokens: MAX_TOKENS,
          reasoning: { effort: 'low', exclude: true },
        }),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (!upstream.ok || !upstream.body) {
        reasons.push(`${model}: ${upstream.status}`)
        continue
      }
      return new Response(upstream.body, {
        headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'x-model': model },
      })
    } catch (error) {
      clearTimeout(timer)
      reasons.push(`${model}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return fail(502, `No model answered (${reasons.join('; ') || 'none configured'}).`)
})
