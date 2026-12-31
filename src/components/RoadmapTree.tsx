import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { tally, useVisibleGroups } from '../lib/scope'
import type { ProblemCard, TopicGroup, TopicGroupId } from '../problems/types'
import { useProgress } from '../hooks/useProgress'
import { useEdgeFade } from './ui/useEdgeFade'

/**
 * The roadmap drawn as the dependency graph it already is.
 *
 * `after` on each group is a DAG, so the layout is a longest path layering and
 * the arrows are a measured SVG overlay: node widths depend on their titles, so
 * the lines are drawn to where the boxes actually landed rather than to guessed
 * coordinates. That keeps the picture correct at any panel width.
 *
 * Nothing is locked. Hovering a group dims everything it does not depend on,
 * which is the whole prerequisite story without a line of prose on the card.
 * Each line fills in brand colour as far as the group it leaves is solved, and
 * the lines out of the current group carry a slow marching dash. That group is
 * the one open slab on the map, so the eye lands on what to do next.
 */

export interface GroupStat {
  group: TopicGroup
  problems: ProblemCard[]
  solved: number
  total: number
}

/** Solved counts per group, and the first group that still has work in it. */
export function useGroupStats(): { stats: GroupStat[]; current: TopicGroupId | null } {
  const progress = useProgress()
  const groups = useVisibleGroups()
  return useMemo(() => {
    const stats = groups.map(({ group, problems }) => ({ group, problems, ...tally(problems, progress) }))
    const current = stats.find((stat) => stat.total > 0 && stat.solved < stat.total)?.group.id ?? null
    return { stats, current }
  }, [groups, progress])
}

/** The soft ping on whatever is current. Reduced motion stops it with everything else. */
export const PULSE: CSSProperties = { animation: 'ring-pulse 2.6s ease-out infinite' }

/** A solved share as an arc, with a tick once it is whole. Grows in from nothing. */
export function ProgressRing({
  solved,
  total,
  size = 32,
}: {
  solved: number
  total: number
  size?: number
}) {
  const id = `ring${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const percent = total ? (solved / total) * 100 : 0
  const done = total > 0 && solved === total

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 36 36" width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="1" y1="0.3" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-aurora-1)' }} />
            <stop offset="0.6" style={{ stopColor: 'var(--color-aurora-2)' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-aurora-3)' }} />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="14.5" fill="none" stroke="var(--color-line)" strokeWidth="4" />
        {solved > 0 && (
          <circle
            cx="18"
            cy="18"
            r="14.5"
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
            className="animate-ring-draw transition-[stroke-dashoffset] duration-700 ease-out"
          />
        )}
      </svg>
      {done && (
        <svg viewBox="0 0 16 16" className="absolute h-[45%] w-[45%] text-brand-dark" fill="none" aria-hidden>
          <path d="m3.4 8.4 3 3 6.2-6.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  )
}

interface Props {
  active: 'all' | TopicGroupId
  onPick: (group: 'all' | TopicGroupId) => void
}

interface Box {
  top: number
  bottom: number
  centerX: number
}

interface Geometry {
  width: number
  height: number
  boxes: Partial<Record<TopicGroupId, Box>>
}

export function RoadmapTree({ active, onPick }: Props) {
  const { stats: nodes, current } = useGroupStats()
  const [focus, setFocus] = useState<TopicGroupId | null>(null)
  const [geometry, setGeometry] = useState<Geometry | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const { onScroll, style: fade } = useEdgeFade(scrollerRef)
  const placed = useRef(false)
  const boxRefs = useRef(new Map<TopicGroupId, HTMLElement>())

  /** Longest path from a root, so a group always sits below its prerequisites. */
  const layers = useMemo(() => {
    const depth = new Map<TopicGroupId, number>(nodes.map((node) => [node.group.id, 0]))
    for (let pass = 0; pass < nodes.length; pass += 1) {
      let moved = false
      for (const node of nodes) {
        const want = node.group.after.reduce(
          (deepest, id) => Math.max(deepest, (depth.get(id) ?? 0) + 1),
          0,
        )
        if ((depth.get(node.group.id) ?? 0) < want) {
          depth.set(node.group.id, want)
          moved = true
        }
      }
      if (!moved) break
    }

    const rows = new Map<number, typeof nodes>()
    for (const node of nodes) {
      const level = depth.get(node.group.id) ?? 0
      const row = rows.get(level)
      if (row) row.push(node)
      else rows.set(level, [node])
    }
    return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row)
  }, [nodes])

  const share = useMemo(
    () => new Map(nodes.map((node) => [node.group.id, node.total ? (node.solved / node.total) * 100 : 0])),
    [nodes],
  )

  /** Everything the focused group leans on, however far back. */
  const lit = useMemo(() => {
    if (!focus) return null
    const byId = new Map(nodes.map((node) => [node.group.id, node.group]))
    const seen = new Set<TopicGroupId>([focus])
    const queue = [focus]
    while (queue.length > 0) {
      const id = queue.pop()
      if (!id) break
      for (const before of byId.get(id)?.after ?? []) {
        if (!seen.has(before)) {
          seen.add(before)
          queue.push(before)
        }
      }
    }
    return seen
  }, [focus, nodes])

  const measure = useCallback(() => {
    const frame = frameRef.current
    if (!frame) return
    const origin = frame.getBoundingClientRect()
    const boxes: Partial<Record<TopicGroupId, Box>> = {}

    for (const [id, element] of boxRefs.current) {
      const rect = element.getBoundingClientRect()
      boxes[id] = {
        top: rect.top - origin.top,
        bottom: rect.bottom - origin.top,
        centerX: rect.left - origin.left + rect.width / 2,
      }
    }

    setGeometry({ width: origin.width, height: origin.height, boxes })
  }, [])

  useLayoutEffect(() => {
    measure()
  }, [measure, layers])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    // Titles reflow once the web font lands, which moves every box.
    let live = true
    document.fonts?.ready.then(() => {
      if (live) measure()
    })
    return () => {
      live = false
      observer.disconnect()
    }
  }, [measure, layers])

  // On a narrow screen the map scrolls. Start it on the group to do next.
  useEffect(() => {
    const scroller = scrollerRef.current
    const frame = frameRef.current
    const box = geometry?.boxes[current ?? nodes[0].group.id]
    if (!scroller || !frame || !box || placed.current) return
    placed.current = true
    scroller.scrollLeft = frame.offsetLeft + box.centerX - scroller.clientWidth / 2
  }, [current, geometry, nodes])

  const registerBox = useCallback((id: TopicGroupId, element: HTMLElement | null) => {
    if (element) boxRefs.current.set(id, element)
    else boxRefs.current.delete(id)
  }, [])

  const edges = nodes.flatMap((node) =>
    node.group.after.map((from) => ({ from, to: node.group.id })),
  )

  return (
    <div className="animate-fade-up relative mb-10">
      {/* A soft wash behind the map, so it reads as one thing. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 bg-[radial-gradient(55%_60%_at_50%_30%,var(--color-brand-soft),transparent_75%)] opacity-80"
      />
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="relative -mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
        style={fade}
      >
        <div ref={frameRef} className="relative mx-auto w-max px-2 py-4 lg:w-full">
          {geometry && (
            <svg
              className="pointer-events-none absolute inset-0 overflow-visible"
              width={geometry.width}
              height={geometry.height}
              aria-hidden="true"
            >
              {edges.map((edge) => {
                const from = geometry.boxes[edge.from]
                const to = geometry.boxes[edge.to]
                if (!from || !to) return null

                const on = lit ? lit.has(edge.from) && lit.has(edge.to) : false
                const faded = lit ? !on : false
                const mid = (from.bottom + to.top) / 2
                const d = `M${from.centerX},${from.bottom} C${from.centerX},${mid} ${to.centerX},${mid} ${to.centerX},${to.top}`
                const filled = share.get(edge.from) ?? 0

                return (
                  <g
                    key={`${edge.from}-${edge.to}`}
                    className="transition-opacity duration-200"
                    opacity={faded ? 0.3 : 1}
                  >
                    <path
                      d={d}
                      fill="none"
                      stroke={on ? 'var(--color-brand-ring)' : 'var(--color-line-strong)'}
                      strokeWidth={on ? 3 : 2}
                      strokeLinecap="round"
                      className="transition-[stroke,stroke-width] duration-200"
                    />
                    {filled > 0 && (
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--color-brand)"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        pathLength={100}
                        strokeDasharray="100"
                        strokeDashoffset={100 - filled}
                        className="animate-ring-draw transition-[stroke-dashoffset] duration-700 ease-out"
                      />
                    )}
                    {edge.from === current && (
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--color-brand)"
                        strokeWidth={2}
                        strokeLinecap="round"
                        pathLength={100}
                        strokeDasharray="1.5 3.5"
                        opacity={0.6}
                        className="animate-dash-flow"
                        style={{ '--dash-dur': '16s' } as CSSProperties}
                      />
                    )}
                  </g>
                )
              })}
            </svg>
          )}

          <div className="relative flex flex-col items-center gap-9">
            {layers.map((row, index) => (
              // From lg up a full row shares the width it has. Under that the map scrolls.
              <div key={index} className="flex justify-center gap-3 lg:w-full">
                {row.map(({ group, solved, total }) => {
                  const done = total > 0 && solved === total
                  const isActive = active === group.id
                  const isCurrent = current === group.id
                  const dim = lit ? !lit.has(group.id) : false

                  return (
                    <button
                      key={group.id}
                      ref={(element) => registerBox(group.id, element)}
                      type="button"
                      onClick={() => onPick(isActive ? 'all' : group.id)}
                      onMouseEnter={() => setFocus(group.id)}
                      onMouseLeave={() => setFocus(null)}
                      onFocus={() => setFocus(group.id)}
                      onBlur={() => setFocus(null)}
                      aria-pressed={isActive}
                      className={`press relative flex w-52 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-[opacity,border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 lg:min-w-0 lg:gap-2 lg:px-2.5 ${
                        isCurrent
                          ? `card-slab outline-offset-2 outline-royal focus-visible:outline-2 ${isActive ? 'outline-2' : ''}`
                          : `border outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                              isActive
                                ? 'border-brand bg-brand-soft shadow-pop ring-2 ring-brand-ring/70'
                                : 'border-line bg-surface shadow-card hover:border-line-strong hover:shadow-pop'
                            }`
                      } ${dim ? 'opacity-35' : ''}`}
                    >
                      {isCurrent && !isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-2xl"
                          // The ping leaves the slab, where its white would not show.
                          style={{ ...PULSE, '--color-brand': 'var(--color-royal)' } as CSSProperties}
                        />
                      )}

                      <ProgressRing solved={solved} total={total} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-3 block text-[12.5px] font-semibold leading-4 text-ink">
                          {group.title}
                        </span>
                        <span
                          className={`mt-0.5 block text-[11px] font-bold tabular-nums ${
                            done && !isCurrent ? 'text-brand-dark' : 'text-muted'
                          }`}
                        >
                          {solved}/{total}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
