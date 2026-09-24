import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ClassEdge, ClassMap } from '../problems/types'

/**
 * Draws the class map as layered boxes with measured arrows between them.
 *
 * The arrows are an SVG overlay rather than borders or pseudo elements because
 * the boxes are laid out by flexbox and their widths depend on their text. We
 * measure where they actually landed and draw to that, so the picture survives
 * a narrow panel, a long class name, or the user resizing the split.
 */

/** Tint by depth, so the facade and the leaves never read as the same thing. */
const DEPTH_TONE = [
  { card: 'border-brand-ring bg-brand-soft', name: 'text-brand-dark', dot: 'bg-brand' },
  { card: 'border-accent-1/30 bg-accent-1/10', name: 'text-accent-1', dot: 'bg-accent-1/100' },
  { card: 'border-accent-2/30 bg-accent-2/10', name: 'text-accent-2', dot: 'bg-accent-2/100' },
  { card: 'border-easy/40 bg-easy/10', name: 'text-easy', dot: 'bg-easy' },
]

/** How long one hop of a flow takes to light up. Matches the CSS keyframes. */
const HOP_MS = 320

interface Box {
  left: number
  top: number
  right: number
  bottom: number
  centerX: number
}

interface Geometry {
  width: number
  height: number
  boxes: Record<string, Box>
}

/**
 * Longest path from a root, so a node always sits below everything that owns
 * it. Iterative with a cap rather than a recursive walk: authored data can
 * contain a cycle by mistake and that should draw something, not hang.
 */
function layerNodes(map: ClassMap): Map<string, number> {
  const depth = new Map<string, number>(map.nodes.map((node) => [node.name, 0]))

  for (let pass = 0; pass < map.nodes.length; pass += 1) {
    let moved = false
    for (const edge of map.edges) {
      const from = depth.get(edge.from)
      const to = depth.get(edge.to)
      if (from === undefined || to === undefined) continue
      if (to < from + 1) {
        depth.set(edge.to, from + 1)
        moved = true
      }
    }
    if (!moved) break
  }

  return depth
}

/** The pair of node names an edge connects, in flow order, or null. */
function edgeKey(edge: ClassEdge): string {
  return `${edge.from}->${edge.to}`
}

/**
 * Position of an edge inside the active flow, or -1. A flow is a chain of class
 * names, so the edge from chain[i] to chain[i + 1] is hop i.
 */
function hopIndex(edge: ClassEdge, flow: string[] | null): number {
  if (!flow) return -1
  for (let index = 0; index + 1 < flow.length; index += 1) {
    if (flow[index] === edge.from && flow[index + 1] === edge.to) return index
  }
  return -1
}

export function ClassMapDiagram({ map }: { map: ClassMap }) {
  const [flowName, setFlowName] = useState<string | null>(null)
  const [geometry, setGeometry] = useState<Geometry | null>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const boxRefs = useRef(new Map<string, HTMLElement>())

  const flowNames = useMemo(() => Object.keys(map.flows), [map])
  const flow = flowName ? (map.flows[flowName] ?? null) : null

  const depth = useMemo(() => layerNodes(map), [map])
  const layers = useMemo(() => {
    const grouped = new Map<number, string[]>()
    for (const node of map.nodes) {
      const level = depth.get(node.name) ?? 0
      const row = grouped.get(level)
      if (row) row.push(node.name)
      else grouped.set(level, [node.name])
    }
    return [...grouped.entries()].sort((a, b) => a[0] - b[0]).map(([, names]) => names)
  }, [map, depth])

  // A wide layer gets narrower cards so a fan out of implementations still
  // reads as one band instead of wrapping into an unreadable block.
  const widest = layers.reduce((most, row) => Math.max(most, row.length), 0)
  const cardWidth = widest >= 4 ? 'w-40' : widest === 3 ? 'w-44' : 'w-56'

  const measure = useCallback(() => {
    const frame = frameRef.current
    if (!frame) return
    const origin = frame.getBoundingClientRect()
    const boxes: Record<string, Box> = {}

    for (const [name, element] of boxRefs.current) {
      const rect = element.getBoundingClientRect()
      boxes[name] = {
        left: rect.left - origin.left,
        top: rect.top - origin.top,
        right: rect.right - origin.left,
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
    for (const element of boxRefs.current.values()) observer.observe(element)
    return () => observer.disconnect()
  }, [measure, layers])

  /**
   * An edge that skips a layer would run straight through the boxes between,
   * label and all. It leaves from the side instead and bends round them.
   */
  const skipsLayer = (edge: ClassEdge) =>
    (depth.get(edge.to) ?? 0) - (depth.get(edge.from) ?? 0) > 1

  const bendX = (from: Box, to: Box) =>
    Math.min(Math.max(from.right, to.right) + 34, (geometry?.width ?? 0) - 4)

  const edgePath = (edge: ClassEdge, from: Box, to: Box) => {
    if (skipsLayer(edge)) {
      const fromY = from.top + (from.bottom - from.top) * 0.6
      const toY = to.top + 14
      const x = bendX(from, to)
      return `M${from.right},${fromY} C${x},${fromY} ${x},${toY} ${to.right + 7},${toY}`
    }
    const startY = from.bottom
    const endY = to.top - 7
    const midY = (startY + endY) / 2
    return `M${from.centerX},${startY} C${from.centerX},${midY} ${to.centerX},${midY} ${to.centerX},${endY}`
  }

  const registerBox = useCallback((name: string, element: HTMLElement | null) => {
    if (element) boxRefs.current.set(name, element)
    else boxRefs.current.delete(name)
  }, [])

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-alt px-3 py-2">
        <span className="text-[11px] font-semibold text-ink-soft">Who owns what</span>
        <span className="flex-1" />
        {flowNames.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setFlowName(flowName === name ? null : name)}
            className={`press rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
              flowName === name
                ? 'bg-brand text-on-brand'
                : 'bg-surface text-ink-soft ring-1 ring-line hover:bg-brand-soft hover:text-brand-dark'
            }`}
          >
            {name}()
          </button>
        ))}
      </div>

      <div ref={frameRef} className="relative px-4 py-5">
        {geometry && (
          <svg
            className="pointer-events-none absolute inset-0"
            width={geometry.width}
            height={geometry.height}
            aria-hidden="true"
          >
            <defs>
              <marker
                id="class-map-head"
                viewBox="0 0 8 8"
                refX="6"
                refY="4"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0.5L7 4L0 7.5z" fill="currentColor" />
              </marker>
            </defs>

            {/* Keyed on the flow so re selecting the same call replays it. */}
            <g key={flowName ?? 'idle'}>
              {map.edges.map((edge) => {
                const from = geometry.boxes[edge.from]
                const to = geometry.boxes[edge.to]
                if (!from || !to) return null

                const hop = hopIndex(edge, flow)
                const path = edgePath(edge, from, to)

                return (
                  <path
                    key={edgeKey(edge)}
                    // The draw on animation dashes the whole path, so it needs
                    // the real length rather than a guess.
                    ref={(element) =>
                      element?.style.setProperty('--len', String(element.getTotalLength()))
                    }
                    d={path}
                    fill="none"
                    strokeWidth={hop >= 0 ? 2.25 : 1.5}
                    markerEnd="url(#class-map-head)"
                    className={
                      hop >= 0 ? 'class-map-edge-live text-brand' : 'text-line-strong'
                    }
                    stroke="currentColor"
                    style={hop >= 0 ? { animationDelay: `${hop * HOP_MS + HOP_MS / 2}ms` } : undefined}
                  />
                )
              })}

              {map.edges.map((edge) => {
                const from = geometry.boxes[edge.from]
                const to = geometry.boxes[edge.to]
                if (!from || !to) return null
                const hop = hopIndex(edge, flow)
                const around = skipsLayer(edge)

                return (
                  <text
                    key={`${edgeKey(edge)}-label`}
                    // Sat closer to the target than the midpoint, so several
                    // arrows leaving one box do not stack their labels. An
                    // arrow that goes round a layer carries its label on the
                    // outside of the bend instead.
                    x={around ? bendX(from, to) + 6 : from.centerX + (to.centerX - from.centerX) * 0.74}
                    y={around ? (from.bottom + to.top) / 2 : from.bottom + (to.top - from.bottom) * 0.7}
                    textAnchor={around ? 'start' : 'middle'}
                    // Painting the stroke first punches the label through the
                    // arrow behind it without needing a background rect.
                    paintOrder="stroke"
                    stroke="var(--color-surface)"
                    strokeWidth="4"
                    strokeLinejoin="round"
                    className={`text-[10px] font-medium ${
                      hop >= 0 ? 'fill-brand-dark' : 'fill-muted'
                    }`}
                  >
                    {edge.label}
                  </text>
                )
              })}
            </g>
          </svg>
        )}

        <div className="relative flex flex-col items-center gap-9">
          {layers.map((names, layerIndex) => (
            <div key={layerIndex} className="flex flex-wrap justify-center gap-4">
              {names.map((name) => {
                const node = map.nodes.find((entry) => entry.name === name)
                if (!node) return null
                const tone = DEPTH_TONE[Math.min(layerIndex, DEPTH_TONE.length - 1)]
                const position = flow ? flow.indexOf(name) : -1

                return (
                  <div
                    key={name}
                    ref={(element) => registerBox(name, element)}
                    className={`${cardWidth} rounded-xl border px-3 py-2.5 transition-shadow ${tone.card} ${
                      position >= 0 ? 'class-map-node-live' : flow ? 'opacity-40' : ''
                    }`}
                    style={
                      position >= 0 ? { animationDelay: `${position * HOP_MS}ms` } : undefined
                    }
                  >
                    <div className={`font-mono text-[13px] font-semibold ${tone.name}`}>
                      {name}
                    </div>

                    <ul className="mt-1.5 space-y-0.5">
                      {node.owns.map((item) => (
                        <li key={item} className="flex gap-1.5 text-[11px] leading-4 text-ink-soft">
                          <span className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${tone.dot}`} />
                          {item}
                        </li>
                      ))}
                    </ul>

                    {node.answers.length > 0 && (
                      <ul className="mt-2 space-y-0.5 border-t border-line/70 pt-1.5">
                        {node.answers.map((item) => (
                          <li key={item} className="text-[11px] leading-4 text-muted italic">
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {flow && (
        <div className="animate-fade-up border-t border-line bg-surface-alt px-3 py-2 font-mono text-[11px] text-ink-soft">
          {flow.join('  →  ')}
        </div>
      )}
    </div>
  )
}
