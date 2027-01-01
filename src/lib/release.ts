/**
 * The desktop app's newest release. The site asks GitHub for it, so a release
 * shows up on `/agents`, and in the apps that are out there, by itself.
 */
const RELEASES = 'https://api.github.com/repos/khangpt2k6/Arena.vie/releases?per_page=10'
/** Everything else that is ever tagged there is not the app. */
const TAG = /^desktop-v(\d+\.\d+\.\d+)$/

/** The installers, as desktop/package.json names them. */
const FILES = {
  windows: 'arena-vie-win-x64.exe',
  mac: 'arena-vie-mac-arm64.dmg',
  macIntel: 'arena-vie-mac-x64.dmg',
  linux: 'arena-vie-linux-x86_64.AppImage',
} as const

export type System = keyof typeof FILES

export const SYSTEM_NAME: Record<System, string> = { windows: 'Windows', mac: 'macOS', macIntel: 'macOS on Intel', linux: 'Linux' }

export interface Release {
  version: string
  /** Its page on GitHub, with the notes and the checksums. */
  page: string
  files: { system: System; url: string; megabytes: number }[]
}

/** One release as GitHub describes it, or null when it is not one of the app. */
export function readRelease(body: unknown): Release | null {
  const { tag_name: tag, html_url: page, assets } = (body ?? {}) as { tag_name?: unknown; html_url?: unknown; assets?: unknown }
  const version = typeof tag === 'string' ? TAG.exec(tag)?.[1] : undefined
  if (!version || typeof page !== 'string' || !page.startsWith('https://github.com/') || !Array.isArray(assets)) return null
  const files = (Object.keys(FILES) as System[]).flatMap((system) => {
    const file = (assets as { name?: unknown; browser_download_url?: unknown; size?: unknown }[]).find(({ name }) => name === FILES[system])
    const url = file?.browser_download_url
    return typeof url === 'string' && url.startsWith('https://github.com/') ? [{ system, url, megabytes: Math.round(Number(file?.size) / 1e6) }] : []
  })
  return files.length ? { version, page, files } : null
}

/** The newest release of the app in GitHub's list. */
export function newest(list: unknown): Release | null {
  const found = (Array.isArray(list) ? list : []).map(readRelease).filter((release) => release !== null)
  return found.reduce<Release | null>((best, release) => (best && !isNewer(release.version, best.version) ? best : release), null)
}

let asked: Promise<Release | null> | null = null

/** Null too when there is none yet, or GitHub cannot be reached. */
export function latestRelease(): Promise<Release | null> {
  return (asked ??= fetch(RELEASES, { headers: { accept: 'application/vnd.github+json' } })
    .then(async (response) => (response.ok ? newest(await response.json()) : null))
    .catch(() => null))
}

/** Whether version `a` is newer than `b`. */
export function isNewer(a: string, b: string): boolean {
  const [left, right] = [a, b].map((version) => version.split('.').map(Number))
  const at = left.findIndex((part, index) => part !== right[index])
  return at >= 0 && left[at] > (right[at] ?? 0)
}

/** The system of this computer, or null for a phone. A Mac does not say which chip it has, and most have the newer one. */
export function systemHere(agent: string): System | null {
  if (/Android|iPhone|iPad|Mobile/.test(agent)) return null
  return /Windows/.test(agent) ? 'windows' : /Mac OS X/.test(agent) ? 'mac' : /Linux/.test(agent) ? 'linux' : null
}
