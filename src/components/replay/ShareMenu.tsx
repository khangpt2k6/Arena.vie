import { useEffect, useRef, useState } from 'react'
import { siteOrigin } from '../../lib/desktop'
import { LONGEST_LINK, pack } from '../../lib/replay/pack'
import type { Review } from '../../lib/replay/useReview'
import type { CallMark } from '../../lib/replay/verdict'
import { loadRook } from '../../lib/rook'

const SQUARE: Record<CallMark, string> = {
  brilliant: '\u{1F7E6}',
  catch: '\u{1F7E6}',
  good: '\u{1F7E9}',
  quiet: '\u2B1C',
  missed: '\u{1F7E8}',
  mistake: '\u{1F7E5}',
  blunder: '\u{1F7E5}',
}

/** The round as a few lines of text. It gives away how it went, and none of the answers. */
export function resultText(review: Review, link: string): string {
  const { judgment, verdicts, passed, round } = review
  const turns = new Map<number, string>()
  for (const verdict of verdicts ?? []) {
    if (verdict?.kind === 'call') turns.set(verdict.moment.turn, (turns.get(verdict.moment.turn) ?? '') + SQUARE[verdict.mark])
  }
  const known = passed.filter((value) => value !== undefined)
  const tests = `${known.at(-1) ?? 0}/${round.total} tests`
  return [`Arena.vie: ${round.problem.title}`, judgment?.score == null ? tests : `Judgment ${judgment.score}, ${tests}`, ...turns.values(), link].join('\n')
}

type Copied = 'link' | 'text' | 'failed' | null

function Option({ title, detail, onClick }: { title: string; detail: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press block w-full rounded-lg px-3 py-2 text-left hover:bg-surface-alt">
      <span className="block text-[13.5px] font-semibold text-ink">{title}</span>
      <span className="block text-[12px] leading-snug text-muted">{detail}</span>
    </button>
  )
}

/** Two ways out: the round itself in a link, or its result as text. */
export function ShareMenu({ review }: { review: Review }) {
  const { problem, replay, starter } = review.round
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState<Copied>(null)
  const [link, setLink] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const { answers } = review.quiz

  // Made ahead of the click: a browser only lets a page copy right after one.
  useEffect(() => {
    let left = false
    void (async () => {
      const script = replay.agent === 'rook' ? await loadRook(replay.slug) : null
      const data = await pack({ ...replay, quiz: answers }, starter, script)
      if (!left) setLink(`${siteOrigin()}${import.meta.env.BASE_URL}replay/shared#${data}`)
    })().catch(() => !left && setLink(null))
    return () => {
      left = true
    }
  }, [answers, replay, starter])

  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const copy = async (what: 'link' | 'text') => {
    const text = what === 'link' ? link! : resultText(review, `${siteOrigin()}${import.meta.env.BASE_URL}problem/${problem.slug}`)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
    } catch {
      setCopied('failed')
    }
    setOpen(false)
    window.setTimeout(() => setCopied(null), 2200)
  }
  const fits = link !== null && link.length <= LONGEST_LINK

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="press inline-flex h-8 items-center gap-1.5 rounded-full border border-night-line bg-night-ink/10 px-3.5 text-[13px] font-semibold text-night-ink hover:bg-night-ink/20"
      >
        <span aria-live="polite">{copied === 'failed' ? 'Could not copy' : copied ? 'Copied' : 'Share'}</span>
      </button>
      {open && (
        <div className="absolute top-10 right-0 z-30 w-72 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-float">
          {fits && <Option title="Copy a link to this review" detail="Anyone who opens it sees every call and the graph. The round is in the link itself." onClick={() => void copy('link')} />}
          <Option title="Copy the result" detail="The score and a square per call. No spoilers." onClick={() => void copy('text')} />
          {link !== null && !fits && <p className="px-3 py-2 text-[12px] leading-snug text-muted">You wrote too much by hand for this round to fit in a link.</p>}
        </div>
      )}
    </div>
  )
}
