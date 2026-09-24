import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  ImportError,
  assembleProblem,
  generationMessages,
  parseGeneration,
  parseQuery,
  parseQuestion,
  refreshHarness,
  rejectCaller,
  type ImportEvent,
  type ImportRequest,
  type ImportedProblem,
  type ParsedQuestion,
} from '../_shared/leetcode.ts'
import { fetchQuestion, randomFreeSlug, slugForId } from '../_shared/leetcodeApi.ts'
import { chatJson } from '../_shared/llm.ts'

/**
 * Scrapes one LeetCode problem and generates its tests, streaming each step
 * as a line of JSON so the lobby can animate what is really happening.
 * Expected outputs are not made here: the browser runs the reference in
 * Pyodide, so a model's guess never becomes a case's answer.
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const DEFAULT_MODELS =
  'qwen/qwen3.8-27b:free,z-ai/glm-5.2:free,nvidia/nemotron-3-ultra-550b-a55b:free,poolside/laguna-s-2.1:free'
// The platform cuts a request off at 150 s. Leave room to send the result.
const BUDGET_MS = 130_000
const RANDOM_TRIES = 6

type Send = (event: ImportEvent) => void

function db() {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
}

/**
 * Only a signed in account may import. Every candidate holds an anonymous
 * session, and a cached import is the room's reference and hidden inputs.
 */
async function callerProblem(req: Request): Promise<string | null> {
  const client = db()
  // Served locally without service credentials: nothing to check against.
  if (!client) return null
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data } = await client.auth.getUser(token)
  return rejectCaller(data.user ? { is_anonymous: data.user.is_anonymous } : null)
}

async function readCache(slug: string): Promise<ImportedProblem | null> {
  const client = db()
  if (!client) return null
  const { data } = await client.from('leetcode_cache').select('payload').eq('slug', slug).maybeSingle()
  const cached = data?.payload as ImportedProblem | undefined
  // Rebuilt on read, so a harness fix reaches problems cached before it.
  return cached ? refreshHarness(cached) : null
}

async function writeCache(problem: ImportedProblem): Promise<void> {
  const client = db()
  if (!client) return
  await client.from('leetcode_cache').upsert({ slug: problem.slug, payload: problem })
}

async function load(slug: string, send: Send): Promise<ParsedQuestion> {
  send({ step: 'fetch', status: 'start' })
  const raw = await fetchQuestion(slug)
  send({ step: 'fetch', status: 'done', detail: `${raw.questionFrontendId}. ${raw.title}` })
  send({ step: 'parse', status: 'start' })
  const parsed = parseQuestion(raw)
  send({ step: 'parse', status: 'done', detail: `${parsed.examples.length} examples` })
  return parsed
}

async function pick(request: ImportRequest, send: Send): Promise<ParsedQuestion> {
  if ('random' in request) {
    for (let attempt = 0; attempt < RANDOM_TRIES; attempt += 1) {
      send({ step: 'resolve', status: 'start', detail: 'spinning' })
      const slug = await randomFreeSlug(request.difficulty)
      send({ step: 'resolve', status: 'done', detail: slug })
      try {
        return await load(slug, send)
      } catch (error) {
        // An unsupported pick is not the user's problem: land somewhere else.
        if (!(error instanceof ImportError)) throw error
      }
    }
    throw new ImportError('Could not land on a supported problem. Spin again.')
  }
  const query = parseQuery(request.query)
  if (!query) throw new ImportError('Type a problem number, slug or link.')
  send({ step: 'resolve', status: 'start' })
  const slug = query.kind === 'id' ? await slugForId(query.id) : query.slug
  send({ step: 'resolve', status: 'done', detail: slug })
  return load(slug, send)
}

async function run(request: ImportRequest, send: Send): Promise<ImportedProblem> {
  const deadline = Date.now() + BUDGET_MS
  const question = await pick(request, send)

  if (!request.refresh) {
    const cached = await readCache(question.slug)
    if (cached) {
      send({ step: 'cache', status: 'done', detail: 'cached' })
      return cached
    }
  }

  const apiKey = Deno.env.get('LLM_API_KEY')
  if (!apiKey) throw new ImportError('The server has no LLM_API_KEY set.')
  const models = (Deno.env.get('LLM_MODELS') || DEFAULT_MODELS)
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean)
  const { value, model } = await chatJson(
    { apiKey, baseUrl: Deno.env.get('LLM_BASE_URL') || 'https://openrouter.ai/api/v1', models },
    generationMessages(question),
    (raw) => parseGeneration(raw, question.signature),
    deadline,
    fetch,
    (attempt) => send({ step: 'generate', status: 'start', detail: attempt }),
  )
  send({ step: 'generate', status: 'done', detail: model })
  const problem = assembleProblem(question, value, model)
  await writeCache(problem).catch(() => {})
  return problem
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('POST only', { status: 405, headers: CORS })
  let request: ImportRequest
  try {
    request = (await req.json()) as ImportRequest
  } catch {
    return new Response('Bad JSON', { status: 400, headers: CORS })
  }

  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: Send = (event) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'))
      try {
        const rejected = await callerProblem(req)
        if (rejected) throw new ImportError(rejected)
        send({ step: 'result', problem: await run(request, send) })
      } catch (error) {
        const message = error instanceof ImportError ? error.message : `Import failed: ${String(error)}`
        send({ step: 'error', message })
      } finally {
        controller.close()
      }
    },
  })
  return new Response(body, {
    headers: { ...CORS, 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
  })
})
