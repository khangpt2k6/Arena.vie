import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { useLandingStats } from './stats'
import { Owl } from '../Owl'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { ArrowRight } from './icons'
import { LoopVideo, PlayToggle } from './LoopVideo'
import { reveal, useInView, useMediaQuery, useScrollProgress } from './motion'
import { ROUNDS } from './rounds'
import type { Round } from './rounds'
import { SplitWords } from './SplitWords'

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
      {sample.slug ? 'Open a sample problem' : 'Browse the problems'}
      <ArrowRight />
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
 * The framed media for the round in front, with the owl that reacts to it.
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
    <div className="relative pt-20">
      {/* Perched on the frame's top right corner and drawn over it, like the
          hero's owl, so the whole sticker shows: the laptop, the magnifier and
          the bulb are the reaction. */}
      <div className="l-perch right-2 top-20 -translate-y-[66%] sm:right-6">
        <Owl key={round.id} mood={round.mood} size={124} motion="pop" alt={round.moodLabel} />
      </div>
      <BrowserFrame title={sample.title ?? round.name} className="l-frame-lit">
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
              sizes="(min-width: 1200px) 700px, (min-width: 1024px) 58vw, 100vw"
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
    </div>
  )
}

/**
 * Phones and tablets: the fight card as a row of chips over one panel.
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
    <div className="mt-10">
      <div
        ref={strip}
        role="tablist"
        aria-label="Interview rounds"
        onKeyDown={onKeyDown}
        className="scroll-strip -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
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
            <span className="l-round-num">R{index + 1}</span>
            <span className="whitespace-nowrap text-[14px] font-bold">{entry.chip}</span>
          </button>
        ))}
        {/* A flex scroller drops its end padding, so the last chip would sit on the edge. */}
        <span aria-hidden="true" className="w-2 shrink-0" />
      </div>

      <div ref={panel} id="round-panel" role="tabpanel" aria-labelledby={`round-tab-${round.id}`} className="mt-6">
        <div key={round.id} className="l-round-copy">
          <p className="l-eyebrow text-muted">
            Round {active + 1} of {ROUNDS.length}
          </p>
          <h3 className="l-display mt-2 text-[30px] leading-[1.05] text-ink">{round.name}</h3>
          <p className="mt-4 text-[16px] leading-[1.65] text-ink-soft">{round.real}</p>
          <p className="mt-2 text-[16px] leading-[1.65] text-ink">{round.here}</p>
          <div className="mt-5">
            <SampleLink round={round} />
          </div>
        </div>
        <div className="mt-6">
          <RoundStage active={active} previous={previous} visited={visited} />
        </div>
      </div>
    </div>
  )
}

/**
 * Desktops: the same eight rounds as a scroll story. The rounds scroll past
 * on the left while the framed clip on the right stays put and swaps to
 * whichever round is crossing the middle of the screen. A rail beside the
 * rounds fills as the reader goes.
 *
 * Every round is plain text in the page, in order, with its own heading and
 * link, so a keyboard or a screen reader reads it as an ordinary list. The
 * stage is a picture of the round being read.
 */
function RoundScroller({ onView }: { onView: OnView }) {
  const { active, previous, visited, select } = useStack(onView)
  const list = useRef<HTMLOListElement>(null)
  const rail = useRef<HTMLSpanElement>(null)
  const head = useRef<HTMLSpanElement>(null)
  const steps = useRef<(HTMLLIElement | null)[]>([])

  // The round crossing a thin band at the middle of the viewport is in front.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) select(Number((entry.target as HTMLElement).dataset.index))
        }
      },
      { rootMargin: '-48% 0px -48% 0px' },
    )
    for (const node of steps.current) if (node) observer.observe(node)
    return () => observer.disconnect()
  }, [select])

  // The jump index under the stage: a quick way to any round for a keyboard
  // or a scanning eye, since the story itself has no tabs on wide screens.
  const jump = (index: number) => {
    const step = steps.current[index]
    if (!step) return
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    step.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' })
    step.focus({ preventScroll: true })
  }

  useScrollProgress(
    list,
    (progress) => {
      rail.current?.style.setProperty('--rail', progress.toFixed(4))
      head.current?.style.setProperty('--rail', progress.toFixed(4))
    },
    { start: 0.5, end: 0.5 },
  )

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-14 xl:gap-20">
      <div className="relative">
        <span aria-hidden="true" className="l-rail">
          <span ref={rail} className="l-rail-fill" />
        </span>
        <span ref={head} aria-hidden="true" className="l-rail-head" />
        <ol ref={list} className="pl-12">
          {ROUNDS.map((round, index) => (
            <li
              key={round.id}
              ref={(node) => {
                steps.current[index] = node
              }}
              id={`round-${round.id}`}
              tabIndex={-1}
              data-index={index}
              data-active={index === active}
              data-passed={index <= active}
              className="l-step"
            >
              <div className="l-step-body l-card">
                <span aria-hidden="true" className="l-step-dot" />
                <p className="l-eyebrow text-muted">
                  Round {index + 1} of {ROUNDS.length}
                  <span className="mx-2 text-line-strong">/</span>
                  {round.languages}
                </p>
                <h3 className="l-display mt-3 text-[34px] leading-[1.05] text-ink">{round.name}</h3>
                <p className="mt-4 text-[16px] leading-[1.65] text-ink-soft">{round.real}</p>
                <p className="mt-2 text-[16px] leading-[1.65] text-ink">{round.here}</p>
                <div className="mt-6">
                  <SampleLink round={round} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <div className="l-stage-sticky">
          <RoundStage active={active} previous={previous} visited={visited} />
          <nav aria-label="Jump to a round" className="mt-5 flex flex-wrap items-center gap-1.5">
            {ROUNDS.map((round, index) => (
              <a
                key={round.id}
                href={`#round-${round.id}`}
                title={round.name}
                aria-current={index === active ? 'step' : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  jump(index)
                }}
                className="l-jump"
              >
                R{index + 1}
                <span className="sr-only">: {round.name}</span>
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  )
}

/** The fight card: the eight tracks listed as the rounds of a loop. */
export function RoundSwitcher() {
  const wide = useMediaQuery('(min-width: 1024px)', true)

  // One event per round per visit to the page, however often it comes back
  // round, and whichever layout showed it.
  const seen = useRef(new Set<string>())
  const onView = useCallback((index: number) => {
    const round = ROUNDS[index].id
    if (seen.current.has(round)) return
    seen.current.add(round)
    track('landing_round_view', { round })
  }, [])

  return (
    <section id="rounds" aria-labelledby="rounds-title" className="scroll-mt-20 pb-24 pt-20 sm:pb-28 sm:pt-32">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="max-w-[720px]">
          <p className="l-eyebrow l-kicker">The rest of the loop</p>
          <h2 id="rounds-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Eight rounds. One arena." />
          </h2>
          <p className="mt-5 text-[17px] leading-[1.65] text-ink-soft">
            The AI round is rarely the whole loop. Algorithms, a debugging repo, a PR review and a design
            whiteboard come with it, each practiced in the format it actually comes in.
          </p>
        </div>

        {wide ? <RoundScroller onView={onView} /> : <RoundTabs onView={onView} />}
      </div>
    </section>
  )
}
