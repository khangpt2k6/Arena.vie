import type { ReactNode } from 'react'
import type { RoundKind } from '../../data/loops/types'

/**
 * How a kind of round is drawn. Eight kinds, four tones: who or what you face
 * is what somebody scans a loop for, and more colors than that stop being
 * told apart.
 */
export type Tone = 'talk' | 'alone' | 'live' | 'ai'

export const TONES: { tone: Tone; label: string }[] = [
  { tone: 'talk', label: 'Talk' },
  { tone: 'alone', label: 'On your own' },
  { tone: 'live', label: 'Live, no AI' },
  { tone: 'ai', label: 'With an AI, or judging code' },
]

const glyph = (path: ReactNode) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
)

export const KINDS: Record<RoundKind, { label: string; tone: Tone; icon: ReactNode }> = {
  talk: { label: 'Talk', tone: 'talk', icon: glyph(<path d="M2.5 4.3c0-.9.7-1.6 1.6-1.6h7.8c.9 0 1.6.7 1.6 1.6v4.9c0 .9-.7 1.6-1.6 1.6H7.4l-3 2.5v-2.5h-.3c-.9 0-1.6-.7-1.6-1.6z" />) },
  assessment: { label: 'Timed test', tone: 'alone', icon: glyph(<><circle cx="8" cy="9" r="4.8" /><path d="M8 6.5V9l1.7 1M6.5 1.8h3" /></>) },
  takehome: { label: 'Take-home', tone: 'alone', icon: glyph(<path d="m2.4 7.4 5.6-4.7 5.6 4.7M4 6.4v6.4h8V6.4M6.7 12.8V9.4h2.6v3.4" />) },
  coding: { label: 'Live coding', tone: 'live', icon: glyph(<path d="M5.2 4.6 1.9 8l3.3 3.4M10.8 4.6 14.1 8l-3.3 3.4M9 3.2 7 12.8" />) },
  practical: { label: 'Practical coding', tone: 'live', icon: glyph(<path d="M8 1.9 13.4 5v6L8 14.1 2.6 11V5zM2.8 5.1 8 8l5.2-2.9M8 8v5.9" />) },
  design: { label: 'Design', tone: 'live', icon: glyph(<><rect x="1.9" y="2.6" width="5" height="3.6" rx="1" /><rect x="9.1" y="9.8" width="5" height="3.6" rx="1" /><path d="M4.4 6.2v3.6c0 .9.7 1.6 1.6 1.6h3.1" /></>) },
  ai: { label: 'Coding with an AI', tone: 'ai', icon: glyph(<><path d="M8 1.9c.5 3.5 2.6 5.6 6.1 6.1-3.5.5-5.6 2.6-6.1 6.1C7.5 10.6 5.4 8.5 1.9 8 5.4 7.5 7.5 5.4 8 1.9Z" /></>) },
  review: { label: 'Code review', tone: 'ai', icon: glyph(<><circle cx="7" cy="7" r="4.6" /><path d="m10.4 10.4 3.4 3.4M5.2 7.2l1.3 1.3 2.5-2.7" /></>) },
}
