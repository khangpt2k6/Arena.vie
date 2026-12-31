import type { Voice } from '../../lib/replay/story'
import type { CallMark, HandMark, Verdict } from '../../lib/replay/verdict'

export type MarkKey = CallMark | HandMark | 'submit' | 'unknown'

interface MarkMeta {
  /** The sign inside the badge, so a mark never rests on colour alone. */
  sign: string
  label: string
  colour: string
}

export const MARKS: Record<MarkKey, MarkMeta> = {
  brilliant: { sign: '!!', label: 'Great catch', colour: 'var(--mark-great)' },
  catch: { sign: '!', label: 'Good catch', colour: 'var(--mark-great)' },
  good: { sign: '\u2713', label: 'Good merge', colour: 'var(--mark-good)' },
  quiet: { sign: '\u2022', label: 'Moved nothing', colour: 'var(--mark-quiet)' },
  missed: { sign: '?!', label: 'Turned down a good one', colour: 'var(--mark-soft)' },
  mistake: { sign: '?', label: 'A bug got through', colour: 'var(--mark-bad)' },
  blunder: { sign: '??', label: 'Broke what worked', colour: 'var(--mark-bad)' },
  fix: { sign: '+', label: 'fix', colour: 'var(--mark-good)' },
  slip: { sign: '\u2212', label: 'slip', colour: 'var(--mark-bad)' },
  plain: { sign: '', label: 'edit', colour: 'var(--mark-quiet)' },
  submit: { sign: '\u2191', label: 'Submitted', colour: 'var(--mark-quiet)' },
  unknown: { sign: '', label: 'Not checked', colour: 'var(--mark-quiet)' },
}

/** What a mark is called. The player's own edits are named after whose they are. */
export function labelOf(mark: MarkKey, voice: Voice): string {
  const { label } = MARKS[mark]
  return mark === 'fix' || mark === 'slip' || mark === 'plain' ? `${voice === 'you' ? 'Your' : 'Their'} ${label}` : label
}

export const markOf = (verdict: Verdict | null | undefined): MarkKey => (!verdict ? 'unknown' : verdict.kind === 'submit' ? 'submit' : verdict.mark)

/** Filled for a yes, hollow for a no. Your own edits are always filled. */
export const isHollow = (verdict: Verdict | null | undefined) => verdict?.kind === 'call' && !verdict.moment.yes

export function MarkBadge({ mark, hollow = false, size = 22 }: { mark: MarkKey; hollow?: boolean; size?: number }) {
  const { sign, colour } = MARKS[mark]
  // Nothing to say about it, so it takes the room of a mark and the look of a dot.
  if (!sign) {
    return (
      <span aria-hidden className="grid shrink-0 place-items-center" style={{ width: size, height: size }}>
        <span className="rounded-full" style={{ width: size * 0.42, height: size * 0.42, background: colour }} />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full font-sans leading-none font-bold"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * (sign.length > 1 ? 0.48 : 0.56)),
        letterSpacing: sign.length > 1 ? '-0.06em' : undefined,
        background: hollow ? 'transparent' : colour,
        color: hollow ? colour : 'var(--mark-sign)',
        boxShadow: hollow ? `inset 0 0 0 2px ${colour}` : undefined,
      }}
    >
      {sign}
    </span>
  )
}
