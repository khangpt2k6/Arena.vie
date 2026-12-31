import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { Timeline } from '../../lib/replay/timeline'
import type { Verdict } from '../../lib/replay/verdict'
import { basename, clockOf } from '../../lib/replay/story'
import type { Voice } from '../../lib/replay/story'
import { MARKS, isHollow, labelOf, markOf } from './marks'

const PAD = { left: 34, right: 26, top: 30, bottom: 26 }

/** The stage an ask names, for the labels under the graph. */
const stageNamed = (ask: string) => /\bstage\s*#?\s*(\d)\b/i.exec(ask)?.[1]

/**
 * The round as a line: how many of the grading tests passed after each move.
 * It grows from the left while positions are being graded, then every call
 * drops onto it. Filled marks were merged, hollow ones turned down.
 */
export function EvalGraph({
  timeline,
  passed,
  total,
  verdicts,
  voice,
  selected,
  onSelect,
}: {
  timeline: Timeline
  /** Tests passing at the start, then after each moment. Undefined where it is not known yet. */
  passed: (number | undefined)[]
  total: number
  /** Null until every position is graded. */
  verdicts: (Verdict | null)[] | null
  voice: Voice
  /** Index of the moment on show, or null for the overview. */
  selected: number | null
  onSelect: (index: number | null) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const clip = `replay${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [hover, setHover] = useState<number | null>(null)
  const [drawn, setDrawn] = useState(0)

  useLayoutEffect(() => {
    const element = box.current!
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(element)
    return () => watch.disconnect()
  }, [])

  const count = timeline.moments.length
  const { width, height } = size
  const step = count ? (width - PAD.left - PAD.right) / count : 0
  const x = (point: number) => PAD.left + point * step
  const y = (value: number) => PAD.top + (1 - (total ? value / total : 0)) * (height - PAD.top - PAD.bottom)

  // The line runs as far as the grades do, holding its level over a position that could not be graded.
  const known = passed.reduce<number>((last, value, index) => (value === undefined ? last : index), -1)
  const levels = useMemo(() => {
    let last = 0
    return passed.map((value) => (last = value ?? last))
  }, [passed])

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(Math.max(0, known)))
    return () => cancelAnimationFrame(frame)
  }, [known])

  const line = useMemo(() => {
    if (known < 0 || !width) return ''
    let path = `M ${x(0)} ${y(levels[0])}`
    for (let point = 1; point <= known; point += 1) {
      const from = y(levels[point - 1])
      const to = y(levels[point])
      const round = Math.min(7, Math.abs(to - from) / 2, step / 2)
      const turn = Math.sign(to - from) * round
      path += round > 0.5
        ? ` L ${x(point) - round} ${from} Q ${x(point)} ${from} ${x(point)} ${from + turn} L ${x(point)} ${to - turn}${point < known ? ` Q ${x(point)} ${to} ${x(point) + round} ${to}` : ` L ${x(point)} ${to}`}`
        : ` L ${x(point)} ${to}`
    }
    return path
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [known, levels, width, height, step, total])

  const labels = useMemo(() => {
    const found: { at: number; text: string }[] = []
    timeline.moments.forEach((moment, index) => {
      const stage = stageNamed(timeline.asks[moment.turn] ?? '')
      if (stage && found.at(-1)?.text !== `Stage ${stage}`) found.push({ at: index, text: `Stage ${stage}` })
    })
    return found
  }, [timeline])

  const nearest = (event: PointerEvent) => {
    const left = event.clientX - box.current!.getBoundingClientRect().left
    return Math.max(0, Math.min(count, Math.round((left - PAD.left) / (step || 1))))
  }

  const ready = verdicts !== null
  const radius = Math.max(5, Math.min(10, step * 0.4))
  const at = selected === null ? null : selected + 1
  const shown = hover ?? null
  const moment = shown ? timeline.moments[shown - 1] : undefined
  const reach = width ? (known < 0 ? 0 : (x(drawn) + 2) / width) : 0

  return (
    <div
      ref={box}
      className="marks-night relative h-full min-h-[8.5rem] w-full touch-pan-y select-none"
      onPointerMove={(event) => event.pointerType !== 'touch' && setHover(nearest(event))}
      onPointerLeave={() => setHover(null)}
      onClick={(event) => {
        const point = nearest(event as unknown as PointerEvent)
        onSelect(point === 0 ? null : point - 1)
      }}
      role="img"
      aria-label={`Tests passing over the round: ${levels[0]} of ${total} at the start${known > 0 ? `, ${levels[known]} at the end` : ''}. The moves are listed next to it.`}
    >
      {width > 0 && (
        <svg width={width} height={height} className="absolute inset-0 overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={`${clip}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8fb0ff" stopOpacity="0.3" />
              <stop offset="1" stopColor="#8fb0ff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={clip}>
              <rect x="0" y="-20" width={width} height={height + 40} className="replay-reveal" style={{ transform: `scaleX(${reach})` }} />
            </clipPath>
          </defs>

          {/* Where all the tests pass, and none. */}
          <line x1={PAD.left} x2={width - PAD.right} y1={y(total)} y2={y(total)} stroke="var(--color-night-muted)" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="6 4" />
          <line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--color-night-line)" />
          <text x={PAD.left - 8} y={y(total) + 4} textAnchor="end" className="fill-night-muted text-[11px] tabular-nums">{total}</text>
          <text x={PAD.left - 8} y={y(0) + 4} textAnchor="end" className="fill-night-muted text-[11px] tabular-nums">0</text>

          {labels.map(({ at: index, text }) => (
            <g key={index}>
              <line x1={x(index) + step / 2} x2={x(index) + step / 2} y1={y(total)} y2={y(0)} stroke="var(--color-night-line)" />
              <text x={x(index) + step / 2 + 6} y={height - 8} className="fill-night-muted text-[11px]">{text}</text>
            </g>
          ))}

          <g clipPath={`url(#${clip})`}>
            {known > 0 && <path d={`${line} L ${x(known)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill={`url(#${clip}-fill)`} />}
            <path d={line} fill="none" stroke="var(--color-sky)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="replay-line" />
          </g>

          {!ready && known >= 0 && <circle cx={x(known)} cy={y(levels[known])} r="5" fill="#fff" className="replay-head" />}

          {(at ?? shown) !== null && (
            <line x1={x((shown ?? at)!)} x2={x((shown ?? at)!)} y1={PAD.top - 12} y2={y(0)} stroke="var(--color-night-ink)" strokeOpacity={shown === null ? 0.45 : 0.3} />
          )}

          {ready &&
            timeline.moments.map((entry, index) => {
              const verdict = verdicts[index]
              const mark = markOf(verdict)
              const { sign, colour } = MARKS[mark]
              const hollow = isHollow(verdict)
              const small = entry.kind !== 'call'
              const r = small ? (mark === 'plain' || mark === 'submit' ? 4 : radius * 0.8) : radius
              const cx = x(index + 1)
              const cy = y(levels[index + 1])
              return (
                <g key={index} className="replay-mark" style={{ animationDelay: `${Math.min(index * 45, 900)}ms` }}>
                  {at === index + 1 && <circle cx={cx} cy={cy} r={r + 5} fill="none" stroke="var(--color-night-ink)" strokeWidth="1.5" />}
                  <circle cx={cx} cy={cy} r={r + 2} fill="var(--color-night)" />
                  <circle cx={cx} cy={cy} r={hollow ? r - 1 : r} fill={hollow ? 'var(--color-night)' : colour} stroke={hollow ? colour : undefined} strokeWidth={hollow ? 2 : undefined} />
                  {sign && r > 7 && (
                    <text x={cx} y={cy + r * 0.38} textAnchor="middle" fill={hollow ? colour : 'var(--mark-sign)'} fontSize={sign.length > 1 ? r * 0.98 : r * 1.12} fontWeight="700" letterSpacing={sign.length > 1 ? '-0.06em' : undefined}>
                      {sign}
                    </text>
                  )}
                </g>
              )
            })}
        </svg>
      )}

      {shown !== null && shown <= known && (
        <div
          className="pointer-events-none absolute z-10 w-max max-w-[15rem] rounded-lg border border-night-line bg-night-raised px-3 py-2 text-[12px] text-night-ink shadow-float"
          style={{ left: Math.min(Math.max(x(shown) + 12, 8), Math.max(8, width - 200)), top: 4 }}
        >
          <p className="font-bold tabular-nums">
            {levels[shown]} of {total} tests
            {shown > 0 && levels[shown] !== levels[shown - 1] && (
              <span className="ml-1.5 font-normal text-night-muted">
                {levels[shown] > levels[shown - 1] ? '+' : '\u2212'}
                {Math.abs(levels[shown] - levels[shown - 1])}
              </span>
            )}
          </p>
          <p className="text-night-muted">
            {!moment
              ? 'The start'
              : `${ready ? labelOf(markOf(verdicts[shown - 1]), voice) : moment.kind === 'call' ? (moment.yes ? 'Merged' : 'Turned down') : labelOf(moment.kind === 'submit' ? 'submit' : 'plain', voice)}${
                  moment.kind === 'call' ? `, ${basename(moment.path)}` : moment.kind === 'hand' ? `, ${moment.paths.map(basename).slice(0, 2).join(', ')}` : ''
                } at ${clockOf(moment.t)}`}
          </p>
        </div>
      )}
    </div>
  )
}
