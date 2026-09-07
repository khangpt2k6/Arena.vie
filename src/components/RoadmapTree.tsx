import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { groupedProblems } from '../problems'
import type { TopicGroupId } from '../problems/types'
import { useProgress } from '../hooks/useProgress'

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
 */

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
  const progress = useProgress()
  const [focus, setFocus] = useState<TopicGroupId | null>(null)
  const [geometry, setGeometry] = useState<Geometry | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const boxRefs = useRef(new Map<TopicGroupId, HTMLElement>())

  const nodes = useMemo(
    () =>
      groupedProblems.map(({ group, problems }) => {
        const solved = problems.filter(
          (problem) => progress[problem.slug]?.status === 'solved',
        ).length
        return { group, total: problems.length, solved }
      }),
    [progress],
  )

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
    return () => observer.disconnect()
  }, [measure, layers])

  const registerBox = useCallback((id: TopicGroupId, element: HTMLElement | null) => {
    if (element) boxRefs.current.set(id, element)
    else boxRefs.current.delete(id)
  }, [])

  const edges = nodes.flatMap((node) =>
    node.group.after.map((from) => ({ from, to: node.group.id })),
  )

  return (
    <div className="mb-4">
      <div className="overflow-x-auto pb-1">
        <div ref={frameRef} className="relative mx-auto w-max px-2 py-3">
          {geometry && (
            <svg
              className="pointer-events-none absolute inset-0"
              width={geometry.width}
              height={geometry.height}
              aria-hidden="true"
            >
              {edges.map((edge) => {
                const from = geometry.boxes[edge.from]
                const to = geometry.boxes[edge.to]
                if (!from || !to) return null

                const on = lit ? lit.has(edge.from) && lit.has(edge.to) : false
                const mid = (from.bottom + to.top) / 2

                return (
                  <path
                    key={`${edge.from}-${edge.to}`}
                    d={`M${from.centerX},${from.bottom} C${from.centerX},${mid} ${to.centerX},${mid} ${to.centerX},${to.top}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={on ? 2 : 1.5}
                    strokeLinecap="round"
                    className={`transition-colors duration-200 ${
                      on ? 'text-brand' : lit ? 'text-line/50' : 'text-line'
                    }`}
                  />
                )
              })}
            </svg>
          )}

          <div className="relative flex flex-col items-center gap-8">
            {layers.map((row, index) => (
              <div key={index} className="flex flex-wrap justify-center gap-3">
                {row.map(({ group, solved, total }) => {
                  const percent = total ? Math.round((solved / total) * 100) : 0
                  const done = total > 0 && solved === total
                  const isActive = active === group.id
                  const dim = lit ? !lit.has(group.id) : false

                  return (
                    <button
                      key={group.id}
                      ref={(element) => registerBox(group.id, element)}
                      type="button"
                      title={group.blurb}
                      onClick={() => onPick(isActive ? 'all' : group.id)}
                      onMouseEnter={() => setFocus(group.id)}
                      onMouseLeave={() => setFocus(null)}
                      onFocus={() => setFocus(group.id)}
                      onBlur={() => setFocus(null)}
                      aria-pressed={isActive}
                      className={`press w-56 rounded-xl border px-3 py-2 text-left transition-all duration-200 ${
                        isActive
                          ? 'border-brand bg-brand-soft ring-2 ring-brand-ring'
                          : done
                            ? 'border-easy/40 bg-easy/5 hover:bg-easy/10'
                            : 'border-line bg-surface hover:bg-surface-alt'
                      } ${dim ? 'opacity-35' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
                          {group.title}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] tabular-nums ${
                            done ? 'font-semibold text-easy' : 'text-muted'
                          }`}
                        >
                          {solved}/{total}
                        </span>
                      </div>

                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-alt">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                            done ? 'bg-easy' : 'bg-brand'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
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
