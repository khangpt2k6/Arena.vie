import type { ReactNode } from 'react'

/**
 * A screenshot dressed as a browser window. The screenshots are the page's
 * main proof, so the chrome is deliberately plain: three dots and the page
 * title, nothing that competes with the app inside it.
 *
 * Every capture is 16:10 (screenshots at 1440 x 900, recordings at 1280 x
 * 800, see scripts/capture_landing.py), so the screen keeps that box before
 * anything arrives and nothing below it jumps.
 */
export function BrowserFrame({
  title,
  tone = 'paper',
  ratio,
  className = '',
  children,
}: {
  title: string
  tone?: 'paper' | 'night'
  /** The screen's aspect ratio, for a capture cropped tighter than 16:10. */
  ratio?: string
  className?: string
  children: ReactNode
}) {
  return (
    <figure className={`l-frame ${className}`} data-tone={tone}>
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

/** The two widths a landing screenshot is saved at: `width` and twice that. */
export function shotSources(name: string, width = 1440): { src: string; srcSet: string } {
  return {
    src: `/landing/${name}.webp`,
    srcSet: `/landing/${name}.webp ${width}w, /landing/${name}@2x.webp ${width * 2}w`,
  }
}
