import { useEffect, useState } from 'react'
import { appLink, desktop } from '../../lib/desktop'
import { SYSTEM_NAME, latestRelease, systemHere } from '../../lib/release'
import type { Release } from '../../lib/release'

/** The desktop app, as soon as there is a release of it. Inside the app there is nothing to download. */
export function AppSection({ round }: { round: string }) {
  const [release, setRelease] = useState<Release | null>(null)
  useEffect(() => {
    if (!desktop) void latestRelease().then(setRelease)
  }, [])
  if (!release) return null
  const here = systemHere(navigator.userAgent)
  const mine = release.files.find(({ system }) => system === here)
  const others = release.files.filter((file) => file !== mine)
  return (
    <section id="app" className="ag-section ag-app animate-fade-up">
      <img src="/brand/app-icon.webp" width={288} height={288} alt="" />
      <div>
        <h2>One click, in the app.</h2>
        <p className="ag-lede">It starts Claude Code or Codex in a terminal under your editor, finds Ollama and LM Studio with nothing to set up, and plays without a connection.</p>
        <div>
          {mine && (
            <a href={mine.url} className="btn-brand press">
              Download for {SYSTEM_NAME[mine.system]}
            </a>
          )}
          {others.map(({ system, url }) => (
            <a key={system} href={url} className={mine ? 'ag-other' : 'btn-outline press'}>
              {SYSTEM_NAME[system]}
            </a>
          ))}
        </div>
        <p className="ag-more">
          Version {release.version}
          {mine && `, ${mine.megabytes} MB`}. It is not signed yet, so your system asks before it opens it the first time. <a href={release.page}>Notes and checksums</a>. Installed already? <a href={appLink(round)}>Open a round in it</a>.
        </p>
      </div>
    </section>
  )
}
