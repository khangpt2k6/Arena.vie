import type { IncomingMessage, ServerResponse } from 'node:http'

export const BUNDLE: string
export function bundleMcp(): Promise<void>
export function nodeHandler(fetch: (request: Request) => Promise<Response>): (request: IncomingMessage & { originalUrl?: string }, response: ServerResponse) => Promise<void>
