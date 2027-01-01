import type { ArenaDesktop } from '../../desktop/src/bridge'

/** What the desktop app adds to the page. In a browser there is nothing here. */
export const desktop: ArenaDesktop | undefined = (globalThis as { arenaDesktop?: ArenaDesktop }).arenaDesktop

/** The site's address for links that are sent to somebody. The app's own pages have one nobody else can open. */
export const siteOrigin = (): string => (desktop || typeof location === 'undefined' ? 'https://arenaofoop.vercel.app' : location.origin)

const LINK = 'arena-vie://'

/** A link that opens this page of the site in the app. */
export const appLink = (path: string): string => `${LINK}open${path}`

/** The page such a link is for, or null when it is none of ours. Any website can make one, so it only ever names a page. */
export function pathIn(link: string): string | null {
  const signedIn = new RegExp(`^${LINK}signed-in/?(\\?.+)$`).exec(link)
  if (signedIn) return `/signed-in${signedIn[1]}`
  const path = new RegExp(`^${LINK}open(/[^/\\\\].*)$`).exec(link)?.[1]
  return path && !path.startsWith('/signed-in') ? path : null
}
