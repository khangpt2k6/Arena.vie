import { useRef, useState } from 'react'
import type { FocusEvent, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ALL_COMPANY_TAGS } from '../../data/companyTags'
import { getCard } from '../../problems/catalog'
import { useVisibleProblems } from '../../lib/scope'
import type { Scene } from '../landing/led/scenes'
import { useInView } from '../landing/motion'
import { Lamps } from './Lamps'
import { fares, levels, rounds, verdicts, voices } from './bannerScenes'
import './banners.css'

interface Banner {
  title: string
  sub: string
  scene: Scene
  to?: string
  onClick?: () => void
}

function Slab({ banner, open, live, onOpen }: { banner: Banner; open: boolean; live: boolean; onOpen: () => void }) {
  const { title, sub, scene, to, onClick } = banner
  const slab = {
    className: 'deck-slab',
    'data-open': open,
    onPointerEnter: (event: PointerEvent) => event.pointerType === 'mouse' && onOpen(),
    onFocus: (event: FocusEvent) => event.target.matches(':focus-visible') && onOpen(),
  }
  const face = (
    <>
      <span aria-hidden="true" className="deck-screen">
        <Lamps scene={scene} open={open} live={live} />
      </span>
      <span aria-hidden="true" className="deck-name">
        {title}
      </span>
      <span className="deck-body">
        <span>
          <span className="deck-title">{title}</span>
          <span className="deck-sub">{sub}</span>
        </span>
        <span aria-hidden="true" className="deck-go">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
            <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
    </>
  )
  return to ? (
    <Link to={to} {...slab}>
      {face}
    </Link>
  ) : (
    <button type="button" onClick={onClick} {...slab}>
      {face}
    </button>
  )
}

/**
 * Where to go from the list, as the landing's deck: one slab open at a time,
 * and pointing at another opens it. On a phone the row scrolls sideways and
 * every slab is one tap, open or not.
 */
export function BannerRow({ onSims }: { onSims: () => void }) {
  const deck = useRef<HTMLDivElement>(null)
  const seen = useInView(deck, 0.3)
  const [open, setOpen] = useState(0)
  const simCount = useVisibleProblems().filter((problem) => problem.category === 'icf').length

  const banners: Banner[] = [
    {
      title: 'AI round',
      sub: `Ride Fares, ${getCard('ai-ride-fares')?.budgetMinutes ?? 50} min`,
      scene: fares,
      to: '/problem/ai-ride-fares',
    },
    { title: 'Merge queue', sub: 'Merge it, or send it back', scene: verdicts, to: '/queue' },
    { title: 'Interview loops', sub: `${ALL_COMPANY_TAGS.length} companies, round by round`, scene: rounds, to: '/loops' },
    { title: 'Interview rooms', sub: 'Live, one on one', scene: voices, to: '/interview' },
    { title: 'Multi-level sims', sub: `${simCount} problems`, scene: levels, onClick: onSims },
  ]

  return (
    <div className="deck-box">
      <div ref={deck} className="deck scroll-strip">
        {banners.map((banner, index) => (
          <Slab
            key={banner.title}
            banner={banner}
            open={index === open}
            live={seen}
            onOpen={() => setOpen(index)}
          />
        ))}
      </div>
    </div>
  )
}
