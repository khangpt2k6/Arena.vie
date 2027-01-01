import { Readable } from 'node:stream'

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
