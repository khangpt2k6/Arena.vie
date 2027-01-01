/**
 * The site out of the app's own folder, under app://arena. Nothing is fetched
 * for it, so a round opens without a connection.
 */
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { net } from 'electron'

export const ORIGIN = 'app://arena'
/** `/__local/<port>/<path>` goes to a program on this computer. */
const LOCAL = '/__local/'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
  '.zip': 'application/zip',
  '.txt': 'text/plain; charset=utf-8',
}

/**
 * Asks Ollama, LM Studio or llama.cpp for the page. They turn away requests
 * that carry the address of a website, and this one carries none.
 */
async function askLocal(request: Request, target: string): Promise<Response> {
  const found = /^(\d{2,5})(\/.*)$/.exec(target)
  // A page on another origin cannot send this header without being allowed to first.
  if (!found || request.headers.get('x-arena') !== '1') return new Response('Not from here.', { status: 403 })
  const post = request.method === 'POST'
  return net.fetch(`http://127.0.0.1:${found[1]}${found[2]}`, {
    method: post ? 'POST' : 'GET',
    signal: request.signal,
    headers: post ? { 'content-type': 'application/json' } : {},
    ...(post ? { body: await request.text() } : {}),
  })
}

/** `policy` is the security policy the website is served with. */
export function serve(root: string, policy: string): (request: Request) => Promise<Response> {
  const page = (file: string, type: string, body: Uint8Array<ArrayBuffer>) =>
    new Response(body, {
      headers: {
        'content-type': type,
        'x-content-type-options': 'nosniff',
        // The sandbox carries its own, and a worker is given none so that it can fetch a model.
        ...(type.startsWith('text/html') && !file.endsWith('sandbox.html') ? { 'content-security-policy': policy } : {}),
      },
    })
  return async (request) => {
    const url = new URL(request.url)
    if (url.host !== 'arena') return new Response(null, { status: 404 })
    if (url.pathname.startsWith(LOCAL)) {
      try {
        return await askLocal(request, url.pathname.slice(LOCAL.length) + url.search)
      } catch {
        return new Response(null, { status: 502 })
      }
    }
    const path = normalize(join(root, decodeURIComponent(url.pathname)))
    if (path !== root && !path.startsWith(root + sep)) return new Response(null, { status: 404 })
    const type = TYPES[extname(path)]
    if (type) {
      try {
        return page(path, type, new Uint8Array(await readFile(path)))
      } catch {
        return new Response(null, { status: 404 })
      }
    }
    // Every other address is a page of the app, which finds its own way from there.
    return page('index.html', TYPES['.html'], new Uint8Array(await readFile(join(root, 'index.html'))))
  }
}
