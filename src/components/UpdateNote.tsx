import { useEffect, useState } from 'react'
import { desktop } from '../lib/desktop'
import { isNewer, latestRelease } from '../lib/release'
import type { Release } from '../lib/release'

/** In the desktop app: a newer one is out. It carries the problems with it, so an old one misses the new ones. */
export function UpdateNote() {
  const [release, setRelease] = useState<Release | null>(null)
  useEffect(() => {
    void latestRelease().then((latest) => latest && desktop && isNewer(latest.version, desktop.version) && setRelease(latest))
  }, [])
  if (!release) return null
  return (
    <div role="status" className="animate-slide-in flex items-center justify-center gap-3 border-b border-brand-ring bg-brand-soft px-4 py-1.5 text-[13px] font-semibold text-ink">
      Arena.vie {release.version} is out.
      <a href={release.page} className="text-brand hover:underline">
        Get it
      </a>
      <button type="button" onClick={() => setRelease(null)} className="font-medium text-muted hover:text-ink">
        Later
      </button>
    </div>
  )
}
