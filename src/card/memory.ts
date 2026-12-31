/** What a card remembers, for the time a chat unloads it and brings it back. */
import type { Host } from './host'
import type { Made, Past } from './story'
import type { Dealt } from './wire'

export interface Kept {
  /** The one that is up. */
  dealt: Dealt
  /** The call on it, if there is one. */
  made?: Made
  /** The ones before it on this card. */
  past: Past[]
}

const isKept = (value: unknown): value is Kept => typeof (value as Kept)?.dealt?.puzzle?.id === 'string' && Array.isArray((value as Kept).past)

/** What a card is known by: the call that brought it up. Not every host says which one that was. */
export const nameOf = (host: Host, came: Dealt): string => `arena-vie.card:${host.context.toolInfo?.id ?? came.puzzle.id}`

/**
 * Some hosts keep it for the card. In the others it is the browser's storage,
 * and where that is off too, the card starts over.
 */
export function recall(host: Host, name: string): Kept | null {
  if (isKept(host.context.viewState)) return host.context.viewState
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(name) ?? 'null')
    return isKept(kept) ? kept : null
  } catch {
    return null
  }
}

export function keep(host: Host, name: string, kept: Kept): void {
  void host.keep(kept).catch(() => {})
  try {
    localStorage.setItem(name, JSON.stringify(kept))
  } catch {
    // See recall.
  }
}
