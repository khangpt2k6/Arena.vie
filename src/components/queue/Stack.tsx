import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import type { Call } from '../../lib/queue/call'
import { arrive, pastTop } from './parts'

interface Card<T> {
  turn: number
  item: T
  /** On its way out, the way the verdict sent it. */
  leaving?: 'left' | 'right'
  /** Pixels it has to be moved to stay where it was when the page scrolled back up. */
  from?: number
}

interface StackOf<T> {
  box: RefObject<HTMLElement | null>
  cards: Card<T>[]
  deal: (next: T, verdict: Call['verdict']) => void
}

/** A little over the length of q-leave in queue.css. */
const LEAVING_MS = 520

/**
 * The stack of pull requests. One is up, and `deal` sends it off to the side
 * the verdict points to and brings up the next. What is up is state and not
 * worked out from the store, because an answer changes the store long before
 * the card is done.
 */
export function useStack<T>(first: () => T): StackOf<T> {
  const still = useReducedMotion()
  const box = useRef<HTMLElement>(null)
  const [cards, setCards] = useState<Card<T>[]>(() => [{ turn: 0, item: first() }])
  const isLeaving = cards.length > 1

  useEffect(() => {
    if (!isLeaving) return
    const timer = setTimeout(() => setCards((all) => all.slice(-1)), LEAVING_MS)
    return () => clearTimeout(timer)
  }, [isLeaving, cards])

  const deal = (next: T, verdict: Call['verdict']) => {
    // On a phone the page has scrolled down the card. The next one starts at its top.
    const from = box.current ? pastTop(box.current) : 0
    if (from) box.current?.scrollIntoView({ behavior: 'instant' })
    setCards((all) => {
      const up = all[all.length - 1]
      const card = { turn: up.turn + 1, item: next }
      return still ? [card] : [{ ...up, leaving: verdict === 'merge' ? 'right' : 'left', from }, card]
    })
  }
  return { box, cards, deal }
}

/** Draws the cards of useStack, with the edges of the next ones showing behind. */
export function Stack<T>({
  stack: { box, cards },
  behind,
  children,
}: {
  stack: StackOf<T>
  /** How many are still to come. */
  behind: number
  children: (item: T, isUp: boolean) => ReactNode
}) {
  const { turn } = cards[cards.length - 1]
  return (
    <section ref={box} className="q-stack">
      {[2, 1].map((place) => place <= behind && (
        <span key={`${turn}-${place}`} className="q-edge" data-far={place === 2} data-new={turn > 0} style={{ '--i': place } as CSSProperties} aria-hidden="true" />
      ))}
      {cards.map((card) => (
        <div
          key={card.turn}
          ref={card.turn > 0 ? arrive : undefined}
          className="q-turn"
          data-new={card.turn > 0}
          data-leaving={card.leaving}
          inert={card.leaving !== undefined}
          style={{ '--from': `${card.from ?? 0}px` } as CSSProperties}
        >
          {children(card.item, card.leaving === undefined)}
        </div>
      ))}
    </section>
  )
}
