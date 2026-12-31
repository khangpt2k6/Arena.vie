import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { track } from '../../lib/analytics'
import { COMPANY_TAGS } from '../../data/companyTags'
import type { CompanyTag } from '../../problems/types'
import { ArrowRight } from './icons'
import { createMatrix } from './led/matrix'
import type { Matrix } from './led/matrix'
import { SCENES } from './led/scenes'
import type { SceneName } from './led/scenes'
import { useInView } from './motion'
import { useLandingStats, type SampleFacts } from './stats'

interface Round {
  slug: string
  scene: SceneName
  /** One line on the job, true to the repository's README. */
  job: string
  stages: number
  company?: CompanyTag
  fallback: SampleFacts
}

/*
 * The AI-assisted rounds on the site, with their facts as a fallback for the
 * moment before the registry loads. The registry's facts win once it is in,
 * so a retitled problem never shows a stale name for long.
 */
const ROUNDS: Round[] = [
  {
    slug: 'ai-ride-fares',
    scene: 'rideFares',
    job: 'Quote a ride: rate card, live surge, promo codes.',
    stages: 3,
    fallback: { title: 'AI Round: Ride Fares', difficulty: 'Medium', budgetMinutes: 50 },
  },
  {
    slug: 'ai-rippling-expense-policy',
    scene: 'expensePolicy',
    job: 'Flag the expenses that break company policy.',
    stages: 3,
    company: 'rippling',
    fallback: { title: 'AI Round: Expense Policy', difficulty: 'Hard', budgetMinutes: 50 },
  },
  {
    slug: 'ai-microsoft-blob-service',
    scene: 'blobStorage',
    job: 'Safe uploads with ETags, and a cache in front.',
    stages: 2,
    company: 'microsoft',
    fallback: { title: 'AI Round: Blob Storage Service', difficulty: 'Hard', budgetMinutes: 45 },
  },
  {
    slug: 'ai-servicenow-case-portal',
    scene: 'casePortal',
    job: 'Review what another assistant wrote, then add a CSV export.',
    stages: 2,
    company: 'servicenow',
    fallback: { title: 'AI Round: Support Case Portal', difficulty: 'Hard', budgetMinutes: 45 },
  },
  {
    slug: 'ai-warehouse-reservations',
    scene: 'warehouse',
    job: 'Hold stock at checkout until it ships or the hold runs out.',
    stages: 3,
    fallback: { title: 'AI Round: Warehouse Reservations', difficulty: 'Advanced', budgetMinutes: 60 },
  },
]

/** One assessment: a slab with its own screen of lamps. */
function Slab({
  round,
  index,
  facts,
  open,
  shown,
  live,
  onOpen,
  onTap,
  onDone,
}: {
  round: Round
  index: number
  facts: SampleFacts
  open: boolean
  /** The deck has been on screen, so the slabs may arrive. */
  shown: boolean
  live: boolean
  onOpen: () => void
  /** Opened by touch, which means someone has taken over from the slideshow. */
  onTap: () => void
  onDone: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const matrixRef = useRef<Matrix | null>(null)
  const tapOpens = useRef(false)
  const still = useReducedMotion()
  const title = facts.title.replace(/^AI Round:\s*/, '')
  const company = round.company ? COMPANY_TAGS[round.company] : null

  useEffect(() => {
    const canvas = canvasRef.current
    const matrix = canvas && createMatrix(canvas, SCENES[round.scene], still)
    if (!canvas || !matrix) return
    matrixRef.current = matrix
    const sized = new ResizeObserver(() => matrix.resize())
    sized.observe(canvas)
    return () => {
      sized.disconnect()
      matrix.destroy()
      matrixRef.current = null
    }
  }, [round.scene, still])
  useEffect(() => matrixRef.current?.setOpen(open), [open, still])
  useEffect(() => matrixRef.current?.setRunning(live), [live, still])

  const onMove = (event: PointerEvent) => {
    const canvas = canvasRef.current
    if (!canvas || event.pointerType !== 'mouse') return
    const box = canvas.getBoundingClientRect()
    matrixRef.current?.point({ x: event.clientX - box.left, y: event.clientY - box.top })
  }
  // A finger's first tap opens the slab and the second one follows the link. A
  // mouse has opened it by pointing, so its click always goes through.
  const onClick = (event: MouseEvent) => {
    if (tapOpens.current) {
      tapOpens.current = false
      event.preventDefault()
      onTap()
      return
    }
    track('landing_cta', { cta: 'ai_round_card', slug: round.slug })
  }

  return (
    <li data-reveal data-shown={shown} data-open={open} style={{ '--i': index } as CSSProperties} className="l-slab">
      <Link
        to={`/problem/${round.slug}`}
        className="l-slab-link"
        onPointerEnter={(event) => event.pointerType === 'mouse' && onOpen()}
        onPointerMove={onMove}
        onPointerLeave={() => matrixRef.current?.point(null)}
        onPointerDown={(event) => {
          tapOpens.current = !open && event.pointerType !== 'mouse'
        }}
        onFocus={(event) => event.target.matches(':focus-visible') && onOpen()}
        onClick={onClick}
      >
        <span aria-hidden="true" className="l-slab-screen">
          <canvas ref={canvasRef} />
        </span>
        <span aria-hidden="true" className="l-slab-mark">
          <img src={company?.logo ?? '/brand/owl-128.webp'} alt="" loading="lazy" decoding="async" />
        </span>
        <span aria-hidden="true" className="l-slab-spine">
          {title}
        </span>
        <span className="l-slab-body">
          <span className="l-slab-title">{title}</span>
          <span className="l-slab-job">{round.job}</span>
          <span className="l-slab-foot">
            <span className="l-slab-go">
              Start
              <ArrowRight />
            </span>
            <span className="l-slab-facts">
              {[company ? `${company.name} style` : 'Original', facts.difficulty, `${facts.budgetMinutes} min`, `${round.stages} stages`].map(
                (fact) => (
                  <span key={fact}>{fact}</span>
                ),
              )}
            </span>
          </span>
        </span>
        {/* Its fill is the clock: when it is full, the next slab opens. */}
        {open && <span aria-hidden="true" className="l-slab-clock" onAnimationEnd={onDone} />}
      </Link>
    </li>
  )
}

/**
 * The assessments as five slabs in a row, one open at a time. The open one
 * springs wide and squeezes the others, and its screen plays a small picture
 * of the job: a fare counting up, expenses being flagged, blocks landing in
 * storage. They take turns while nobody is pointing at them; pointing at one,
 * tabbing to it or tapping it opens it. On a phone the row is a column.
 *
 * Under reduced motion nothing plays or takes turns and the screens are still.
 */
export function AssessmentDeck() {
  const deck = useRef<HTMLUListElement>(null)
  const seen = useInView(deck, 0.3)
  const stats = useLandingStats()
  const [open, setOpen] = useState(0)
  const [held, setHeld] = useState(false)
  const [taken, setTaken] = useState(false)
  const [shown, setShown] = useState(false)
  // All five arrive together, even when the last is still below the fold.
  if (seen && !shown) setShown(true)

  return (
    <ul
      ref={deck}
      className="l-deck"
      data-turning={seen && !held && !taken}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {ROUNDS.map((round, index) => (
        <Slab
          key={round.slug}
          round={round}
          index={index}
          facts={stats?.samples[round.slug] ?? round.fallback}
          open={open === index}
          shown={shown}
          live={seen}
          onOpen={() => setOpen(index)}
          onTap={() => {
            setOpen(index)
            setTaken(true)
          }}
          onDone={() => setOpen((index + 1) % ROUNDS.length)}
        />
      ))}
    </ul>
  )
}
