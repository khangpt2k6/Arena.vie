// The MCP server as one file: server/mcp/ is TypeScript and shares the app's
// own code, and a function on Vercel is plain JavaScript that has neither.
// `npm run build` makes it, and so does the dev server when somebody calls /mcp.
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { loadEnv } from 'vite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const BUNDLE = fileURLToPath(new URL('../dist-mcp/server.js', import.meta.url))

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

if (import.meta.main) await bundleMcp()
