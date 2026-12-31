// The MCP server as one file: server/mcp/ is TypeScript and shares the app's
// own code, and a function on Vercel is plain JavaScript that has neither.
// `npm run build` makes it, and so does the dev server when somebody calls /mcp.
import { existsSync, readFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { loadEnv } from 'vite'
import { bundleCard } from './card-bundle.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const BUNDLE = fileURLToPath(new URL('../dist-mcp/server.js', import.meta.url))

/** `import card from 'arena:card'`: src/card, built into one page. */
const cardAsText = {
  name: 'card-as-text',
  setup(build) {
    build.onResolve({ filter: /^arena:card$/ }, ({ path }) => ({ path, namespace: 'card' }))
    build.onLoad({ filter: /.*/, namespace: 'card' }, async () => ({ contents: await bundleCard(), loader: 'text' }))
  },
}

export async function bundleMcp() {
  // The same two public values the site is built with, so the function and the page always meet on the same relay.
  const { VITE_SUPABASE_URL = '', VITE_SUPABASE_ANON_KEY = '' } = loadEnv('production', ROOT, 'VITE_SUPABASE_')
  await build({
    absWorkingDir: ROOT,
    entryPoints: ['server/mcp/vercel.ts'],
    outfile: BUNDLE,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    logLevel: 'warning',
    plugins: [cardAsText],
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.VITE_SUPABASE_URL': JSON.stringify(VITE_SUPABASE_URL),
      'process.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(VITE_SUPABASE_ANON_KEY),
    },
    // Packages written for require() still look for it.
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  })
}

/** Puts a handler that speaks Request and Response behind Node's own server. */
export function nodeHandler(fetch) {
  return async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const hangUp = new AbortController()
    response.on('close', () => !response.writableEnded && hangUp.abort())
    const headers = Object.entries(request.headers).flatMap(([name, value]) => (Array.isArray(value) ? value.map((one) => [name, one]) : [[name, value]]))
    const answer = await fetch(
      new Request(`http://${request.headers.host}${request.originalUrl ?? request.url}`, {
        method: request.method,
        headers,
        signal: hangUp.signal,
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      }),
    )
    response.writeHead(answer.status, Object.fromEntries(answer.headers))
    if (answer.body) Readable.fromWeb(answer.body).pipe(response)
    else response.end()
  }
}

/** The card asks the site for its typeface, by a name the site's own build made up. Both have to have come to the same one. */
function checkAssets() {
  const asked = [...new Set([...readFileSync(BUNDLE, 'utf-8').matchAll(/https:\/\/arenaofoop\.vercel\.app\/(assets\/[\w.-]+)/g)].map((match) => match[1]))]
  const missing = asked.filter((file) => !existsSync(`${ROOT}dist/${file}`))
  if (!asked.length || missing.length) throw new Error(`The card asks the site for ${missing.join(', ') || 'no typeface'}, and dist/ does not have it.`)
}

if (import.meta.main) {
  // The dev server hands its own down, and with that one the card would carry React for developers.
  process.env.NODE_ENV = 'production'
  await bundleMcp()
  if (process.argv.includes('--check-dist')) checkAssets()
}
