/**
 * The invite link, and the reverse trip from whatever a candidate pastes back
 * to the six characters join_room wants.
 *
 * One place for both, so the lobby, the join page and the Invite button in the
 * room can never disagree about the shape of a link. BASE_URL carries the
 * GitHub Pages prefix and already ends in a slash.
 */

import { siteOrigin } from '../desktop'

export const CODE_LENGTH = 6

/** join_room upper cases before it compares, so case never matters on the way in. */
const BARE = /^[A-Za-z0-9]{6}$/

export function inviteLink(code: string): string {
  return `${siteOrigin()}${import.meta.env.BASE_URL}interview/join/${code.toUpperCase()}`
}

/**
 * The code in a bare code, an invite link, or a link carrying ?code=. Null for
 * anything else, including a code that is still being typed.
 *
 * Links are read by pattern rather than by origin, so a link from the Pages
 * build still works when pasted into a local one and the other way round. The
 * `code:` form is the sentence the Invite button used to copy, which is still
 * sitting in people's chat history.
 */
export function codeFrom(text: string): string | null {
  const trimmed = text.trim()
  if (BARE.test(trimmed)) return trimmed.toUpperCase()

  const path = /\/interview\/join\/([A-Za-z0-9]{6})(?![A-Za-z0-9])/.exec(trimmed)
  if (path) return path[1].toUpperCase()

  const named = /\bcode\s*[:=]\s*([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(trimmed)
  if (named) return named[1].toUpperCase()

  return null
}

/**
 * What the code box holds after a keystroke or a paste.
 *
 * A pasted link collapses to its code. Anything else is kept as the letters
 * and digits typed so far, capped at six, so a half typed code stays on screen
 * instead of being thrown away for not being a code yet. A link with no code
 * in it clears the box rather than leaving the first six letters of the URL.
 */
export function codeDraft(text: string): string {
  const found = codeFrom(text)
  if (found) return found
  if (/[/:?]/.test(text)) return ''
  return text.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, CODE_LENGTH)
}
