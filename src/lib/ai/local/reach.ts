/**
 * Calling a program on this computer from a page on the web.
 *
 * Two doors have to be open. The browser asks the person whether this site may
 * reach programs on their computer, and the program itself decides which sites
 * it answers. A closed door looks the same as nobody home, so this finds out
 * which one it was: what to do about it differs.
 */
import { LocalError } from './types'

/** What the desktop app puts on the page: requests that leave from the app and not from a website. */
interface Bridge {
  fetch(url: string, init: { method: string; headers: Record<string, string>; body?: string }, signal?: AbortSignal): Promise<Response>
}

const bridge = (): Bridge | undefined => (globalThis as { arenaDesktop?: Bridge }).arenaDesktop

/** `denied` is a no from the person, `prompt` means they will be asked. */
export type Permission = 'granted' | 'denied' | 'prompt' | 'unknown'

export async function permission(): Promise<Permission> {
  // A page that comes from this computer itself may ask without a question.
  if (bridge() || isHere(globalThis.location?.origin ?? '')) return 'granted'
  try {
    const { state } = await navigator.permissions.query({ name: 'loopback-network' as PermissionName })
    return state
  } catch {
    // This browser has no such question, or another name for it.
    return 'unknown'
  }
}

/** Only this computer. The page's own rules let nothing else through without https either. */
export function isHere(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return (protocol === 'http:' || protocol === 'https:') && ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
  } catch {
    return false
  }
}

export interface Ask {
  body?: unknown
  signal?: AbortSignal
  /** Gives up after this long without the first byte. */
  patience?: number
}

/** One request to a program on this computer. Throws a LocalError that says what is in the way. */
export async function reach(url: string, { body, signal, patience }: Ask = {}): Promise<Response> {
  if (!isHere(url)) throw new LocalError('That address is not on this computer.')
  const ended = new AbortController()
  const stop = () => ended.abort()
  // Not taken off again: Stop has to end the answer while it streams, and not only the wait for it.
  signal?.addEventListener('abort', stop, { once: true })
  const timer = patience ? setTimeout(stop, patience) : undefined
  const init = {
    method: body === undefined ? 'GET' : 'POST',
    headers: (body === undefined ? {} : { 'Content-Type': 'application/json' }) as Record<string, string>,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }
  try {
    const app = bridge()
    return await (app ? app.fetch(url, init, ended.signal) : fetch(url, { ...init, signal: ended.signal }))
  } catch (error) {
    if (signal?.aborted) throw error
    if ((await permission()) === 'denied') throw new LocalError('This browser does not let the site reach programs on your computer.', 'blocked')
    if (!bridge() && (await answers(url))) throw new LocalError('It is running and turns this site away.', 'refused')
    throw new LocalError('Nothing answered there.', 'silent')
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Whether something listens there at all. This kind of request may not read
 * the answer, so it goes through even where the site is not welcome.
 */
async function answers(url: string): Promise<boolean> {
  try {
    await fetch(url, { mode: 'no-cors', signal: AbortSignal.timeout(4_000) })
    return true
  } catch {
    return false
  }
}
