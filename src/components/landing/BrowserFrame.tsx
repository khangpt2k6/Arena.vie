import type { ReactNode } from 'react'

/**
 * The app dressed as a browser window. What it holds is the page's main proof,
 * so the chrome is deliberately plain: three dots and a title, nothing that
 * competes with the app inside it.
 *
 * Recordings are 16:10 (scripts/screencast.py), so the screen keeps that box
 * before anything arrives and nothing below it jumps.
 */
export function BrowserFrame({
  title,
  ratio,
  children,
}: {
  title: string
  /** The screen's aspect ratio, for something that is not 16:10. */
  ratio?: string
  children: ReactNode
}) {
  return (
    <figure className="l-frame">
      <div className="l-frame-bar" aria-hidden="true">
        <span className="l-frame-dots">
          <span />
          <span />
          <span />
        </span>
        <span className="l-frame-title">{title}</span>
      </div>
      <div className="l-frame-screen" style={ratio ? { aspectRatio: ratio } : undefined}>
        {children}
      </div>
    </figure>
  )
}
