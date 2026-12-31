import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { reveal, useInView } from './motion'
import './mergeThis.css'

// The card brings the diff view, the highlighter and three pull requests with it.
const MergeCard = lazy(() => import('./MergeCard'))

/**
 * The site in one question, answered right here: a pull request an AI wrote,
 * with green tests, to merge or to send back. It is the merge queue's own card
 * and the answer counts there, so /queue goes on from it.
 */
export function MergeThis() {
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box, 0.2)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const node = box.current
    if (!node || typeof IntersectionObserver === 'undefined') return setNear(true)
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '900px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="merge" aria-labelledby="merge-title" className="l-section l-merge" data-seen={seen}>
      <div className="l-wrap">
        <div ref={reveal} data-reveal>
          <h2 id="merge-title" className="l-h2">
            Would you merge this?
          </h2>
          <p className="l-lede">An AI wrote it and its tests pass. More than half of these hide a bug.</p>
        </div>
        <div ref={box} className="l-merge-box">
          <Suspense fallback={<div className="l-merge-wait" />}>{near ? <MergeCard reading={seen} /> : <div className="l-merge-wait" />}</Suspense>
        </div>
      </div>
    </section>
  )
}
