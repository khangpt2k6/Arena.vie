import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { useLandingStats } from './stats'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { LoopVideo, PlayToggle } from './LoopVideo'
import { Spark } from './icons'
import { Morph } from './Morph'
import { reveal, useInView } from './motion'
import { ROUNDS } from './rounds'
import type { Round } from './rounds'

/*
 * The sample's facts once the registry is in. Until then the link is trusted:
 * rounds.ts keeps every `sample` a real slug, and the frame
 * title falls back to the round's name for that moment.
 */
function useSample(round: Round) {
  const stats = useLandingStats()
  const facts = stats?.samples[round.sample]
  const missing = stats !== null && !facts
  return { slug: missing ? null : round.sample, title: facts?.title }
}

function SampleLink({ round }: { round: Round }) {
  const sample = useSample(round)
  return (
    <Link to={sample.slug ? `/problem/${sample.slug}` : '/problems'} className="l-outline">
      {sample.slug ? 'Open a sample' : 'Browse problems'}
    </Link>
  )
}

type OnView = (index: number) => void

/** Which rounds have been shown, the one in front and the one just before it. */
function useStack(onView: OnView) {
  const [active, setActive] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [visited, setVisited] = useState<ReadonlySet<number>>(() => new Set([0, 1]))
  const current = useRef(0)

  // Mounting a round's media is what starts its poster or screenshot loading,
  // so the next round is always mounted one step ahead of the reader.
  const warm = useCallback((index: number) => {
    setVisited((was) => {
      if (was.has(index) && (index + 1 >= ROUNDS.length || was.has(index + 1))) return was
      const next = new Set(was)
      next.add(index)
      if (index + 1 < ROUNDS.length) next.add(index + 1)
      return next
    })
  }, [])

  const select = useCallback(
    (index: number) => {
      onView(index)
      if (index === current.current) return
      warm(index)
      setPrevious(current.current)
      current.current = index
      setActive(index)
    },
    [warm, onView],
  )

  return { active, previous, visited, select, warm }
}

/**
 * The framed media for the round in front.
 *
 * Every round already shown stays mounted underneath and the one in front
 * fades in on top, so a switch crossfades instead of flashing an empty frame.
 * Only the clip in front plays; the rest sit paused on their posters.
 */
function RoundStage({
  active,
  previous,
  visited,
}: {
  active: number
  previous: number | null
  visited: ReadonlySet<number>
}) {
  const [paused, setPaused] = useState(false)
  const round = ROUNDS[active]
  const sample = useSample(round)

  return (
    <BrowserFrame title={sample.title ?? round.name}>
      {ROUNDS.map((entry, index) => {
        if (!visited.has(index)) return null
        const front = index === active
        const state = front ? 'active' : index === previous ? 'under' : 'hidden'
        return entry.media.kind === 'video' ? (
          <LoopVideo
            key={entry.id}
            name={entry.media.name}
            label={entry.mediaLabel}
            active={front}
            paused={paused}
            className="l-shot"
            state={state}
          />
        ) : (
          <img
            key={entry.id}
            {...shotSources(entry.media.name)}
            sizes="(min-width: 1200px) 760px, (min-width: 1024px) 64vw, 100vw"
            width={1440}
            height={900}
            alt={front ? entry.mediaLabel : ''}
            aria-hidden={front ? undefined : true}
            loading="lazy"
            decoding="async"
            className="l-shot"
            data-state={state}
          />
        )
      })}
      {round.media.kind === 'video' && <PlayToggle paused={paused} onToggle={() => setPaused((was) => !was)} />}
    </BrowserFrame>
  )
}

/**
 * The stages as tabs over one panel: a row of chips that scrolls sideways on
 * phones and tablets, a column of rows beside the panel on wide screens
 * (landing.css, .l-stage-tabs).
 *
 * A tablist with automatic activation. Arrow keys move in either axis, Home
 * and End jump to the ends, and only the selected chip is in the tab order,
 * so Tab leaves the row and lands in the panel.
 */
function RoundTabs({ onView }: { onView: OnView }) {
  const { active, previous, visited, select, warm } = useStack(onView)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const strip = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const settled = useRef(false)
  const panelSeen = useInView(panel, 0.3)
  const round = ROUNDS[active]

  // The first round is in front before anyone picks it. It counts as viewed
  // once the panel is actually on screen.
  useEffect(() => {
    if (panelSeen) onView(active)
  }, [panelSeen, active, onView])

  const go = (index: number) => {
    select(index)
    tabs.current[index]?.focus()
  }

  // Keep the chosen chip in view by scrolling the chip row sideways, and only
  // the row: scrollIntoView would also scroll the window to reach a row below
  // the fold, which on a phone skipped the whole hero on load. The first
  // render is left alone, since round 1 is already at the start of the row.
  useEffect(() => {
    if (!settled.current) {
      settled.current = true
      return
    }
    const row = strip.current
    const chip = tabs.current[active]
    if (!row || !chip) return
    const left = row.scrollLeft + chip.getBoundingClientRect().left - row.getBoundingClientRect().left - 16
    const right = left + chip.offsetWidth + 32
    if (left >= row.scrollLeft && right <= row.scrollLeft + row.clientWidth) return
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' })
  }, [active])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = ROUNDS.length - 1
    const moves: Record<string, number> = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowDown: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    go(moves[event.key])
  }

  return (
    <div className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start lg:gap-14">
      <div
        ref={strip}
        role="tablist"
        aria-label="Interview stages"
        onKeyDown={onKeyDown}
        className="l-stage-tabs scroll-strip"
      >
        {ROUNDS.map((entry, index) => (
          <button
            key={entry.id}
            ref={(node) => {
              tabs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`round-tab-${entry.id}`}
            aria-selected={index === active}
            aria-controls="round-panel"
            tabIndex={index === active ? 0 : -1}
            onClick={() => select(index)}
            onPointerEnter={() => warm(index)}
            className="l-round-tab press"
          >
            <span className="l-round-num">S{index + 1}</span>
            <span className="l-round-name">{entry.chip}</span>
          </button>
        ))}
        {/* A flex scroller drops its end padding, so the last chip would sit on the edge. */}
        <span aria-hidden="true" className="w-2 shrink-0 lg:hidden" />
      </div>

      <div ref={panel} id="round-panel" role="tabpanel" aria-labelledby={`round-tab-${round.id}`} className="mt-6 lg:mt-0 lg:flex lg:flex-col-reverse lg:gap-8">
        <div key={round.id} className="l-round-copy lg:flex lg:items-end lg:justify-between lg:gap-10">
          <div className="max-w-[60ch]">
            <p className="l-stage-count">
              Stage {active + 1} of {ROUNDS.length}
            </p>
            <h3 className="l-h3 l-h3-lg mt-2">{round.name}</h3>
            <p className="mt-2 text-[16px] leading-[1.6] text-ink">{round.here}</p>
          </div>
          <div className="mt-5 shrink-0 lg:mt-0">
            <SampleLink round={round} />
          </div>
        </div>
        <div className="l-stage-art mt-7 lg:mt-0">
          <div aria-hidden="true" className="l-stage-morph">
            <Morph shapes={['flower', 'squircle', 'triangle', 'blob']} hole={0.3} color="var(--l-violet)" period={3.9} spin={-7} delay={2.6} />
          </div>
          <RoundStage active={active} previous={previous} visited={visited} />
        </div>
      </div>
    </div>
  )
}

/** The interview stages: the tracks listed as the stages of one hiring process. */
export function RoundSwitcher() {
  // One event per round per visit to the page, however often it comes back
  // round.
  const seen = useRef(new Set<string>())
  const onView = useCallback((index: number) => {
    const round = ROUNDS[index].id
    if (seen.current.has(round)) return
    seen.current.add(round)
    track('landing_round_view', { round })
  }, [])

  return (
    <section id="rounds" aria-labelledby="rounds-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-head-split">
          <div>
            <p className="l-eyebrow l-kicker">
              <Spark className="l-eyebrow-spark" />
              Interview stages
            </p>
            <h2 id="rounds-title" className="l-h2">
              Eight interview stages, one platform
            </h2>
          </div>
          <p className="l-lede">Algorithms, debugging, PR review and system design, each practiced in its actual format.</p>
        </div>

        <RoundTabs onView={onView} />
      </div>
    </section>
  )
}
