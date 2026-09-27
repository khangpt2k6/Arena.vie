import { useEffect, useRef, useState } from 'react'
import { problems, roomReady } from '../../problems'
import { Segmented } from '../ui/Segmented'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { easeOutCubic, sliceAt, spinTo } from '../../lib/wheel'
import './leetcode.css'

export type LeetDifficulty = 'EASY' | 'MEDIUM' | 'HARD'
type Mode = 'builtin' | 'leetcode'
type Tone = 'easy' | 'medium' | 'hard'

interface Slice {
  key: string
  label: string
  title: string
  tone: Tone
}

const SPIN_MS = 4200
const C = 150
const R = 142

function short(text: string): string {
  return text.length > 16 ? `${text.slice(0, 15)}…` : text
}

const BUILTIN: Slice[] = problems.filter(roomReady).map((problem) => ({
  key: problem.slug,
  label: short(problem.title),
  title: problem.title,
  tone: problem.difficulty.toLowerCase() as Tone,
}))

const TONES: Tone[] = ['easy', 'medium', 'hard']
const LEET: Slice[] = Array.from({ length: 12 }, (_, index) => {
  const tone = TONES[index % 3]
  const label = tone[0].toUpperCase() + tone.slice(1)
  return { key: `${tone}-${index}`, label, title: `Random ${label}`, tone }
})

const TONE_TEXT: Record<Tone, string> = { easy: 'text-easy', medium: 'text-medium', hard: 'text-hard' }

function point(angle: number, radius: number): [number, number] {
  const rad = (angle * Math.PI) / 180
  return [C + radius * Math.sin(rad), C - radius * Math.cos(rad)]
}

function slicePath(index: number, count: number): string {
  const size = 360 / count
  const [x0, y0] = point(index * size, R)
  const [x1, y1] = point((index + 1) * size, R)
  return `M${C} ${C} L${x0} ${y0} A${R} ${R} 0 ${size > 180 ? 1 : 0} 1 ${x1} ${y1} Z`
}

export function ProblemWheel({
  onClose,
  onPickBuiltin,
  onPickLeetCode,
}: {
  onClose: () => void
  onPickBuiltin: (slug: string) => void
  onPickLeetCode: (difficulty: LeetDifficulty) => void
}) {
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<Mode>('builtin')
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [landed, setLanded] = useState<number | null>(null)
  const [tick, setTick] = useState(0)
  const frame = useRef(0)
  const slices = mode === 'builtin' ? BUILTIN : LEET
  const count = slices.length

  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !spinning) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spinning, onClose])

  const spin = () => {
    if (spinning) return
    // The pick is made first; the animation only travels to it.
    const index = Math.floor(Math.random() * count)
    const target = spinTo(rotation, index, count, reduced ? 0 : 5, Math.random() * 2 - 1)
    setLanded(null)
    if (reduced) {
      setRotation(target)
      setLanded(index)
      return
    }
    setSpinning(true)
    const from = rotation
    const started = performance.now()
    let lastSlice = sliceAt(from, count)
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / SPIN_MS)
      const at = from + (target - from) * easeOutCubic(t)
      setRotation(at)
      const current = sliceAt(at, count)
      if (current !== lastSlice) {
        lastSlice = current
        setTick((value) => value + 1)
      }
      if (t < 1) {
        frame.current = requestAnimationFrame(step)
      } else {
        setSpinning(false)
        setLanded(index)
      }
    }
    frame.current = requestAnimationFrame(step)
  }

  const switchMode = (next: Mode) => {
    if (spinning) return
    setMode(next)
    setLanded(null)
  }

  const use = () => {
    if (landed === null) return
    const slice = slices[landed]
    if (mode === 'builtin') onPickBuiltin(slice.key)
    else onPickLeetCode(slice.tone.toUpperCase() as LeetDifficulty)
  }

  const result = landed !== null && !spinning ? slices[landed] : null

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-[rgb(4_10_8/0.42)] px-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wheel-title"
      onClick={() => !spinning && onClose()}
    >
      <div
        className="animate-pop-in relative w-full max-w-[400px] rounded-[20px] border border-line bg-surface px-5 pb-6 pt-5 shadow-float sm:px-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <h2 id="wheel-title" className="text-[16px] font-bold text-ink">Lucky wheel</h2>
          <Segmented
            className="ml-auto"
            label="Wheel pool"
            value={mode}
            onChange={switchMode}
            options={[
              { value: 'builtin', label: 'Built-in' },
              { value: 'leetcode', label: 'LeetCode' },
            ]}
          />
        </div>

        <div className="relative mx-auto mt-5 aspect-square w-full max-w-[300px]">
          <span
            key={tick}
            className="lc-tick absolute left-1/2 top-[-4px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-ink"
            aria-hidden="true"
          />
          <svg viewBox="0 0 300 300" className="h-full w-full drop-shadow-[0_6px_18px_rgb(0_0_0/0.12)]">
            <g transform={`rotate(${rotation} ${C} ${C})`}>
              {slices.map((slice, index) => {
                const center = (index + 0.5) * (360 / count)
                return (
                  <g key={slice.key}>
                    <path
                      d={slicePath(index, count)}
                      fill={`var(--color-${slice.tone})`}
                      fillOpacity={index % 2 ? 0.78 : 0.95}
                      stroke="var(--color-surface)"
                      strokeWidth={1}
                    />
                    <g transform={`rotate(${center} ${C} ${C})`}>
                      <text
                        x={C}
                        y={C - R * 0.56}
                        transform={`rotate(-90 ${C} ${C - R * 0.56})`}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="white"
                        fontSize={count > 20 ? 6.5 : 12}
                        fontWeight={600}
                      >
                        {slice.label}
                      </text>
                    </g>
                  </g>
                )
              })}
            </g>
            <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-line-strong)" strokeWidth={2} />
          </svg>
          <button
            type="button"
            onClick={spin}
            disabled={spinning}
            className="press absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-surface bg-ink text-[13px] font-bold text-surface shadow-pop disabled:opacity-80"
          >
            {spinning ? '...' : 'Spin'}
          </button>
        </div>

        <div className="mt-5 min-h-[76px]" aria-live="polite">
          {result ? (
            <div className="animate-pop-in flex items-center gap-3 rounded-xl border border-line bg-surface-alt/60 px-3.5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold text-ink">{result.title}</p>
                <p className={`text-[12px] font-semibold capitalize ${TONE_TEXT[result.tone]}`}>{result.tone}</p>
              </div>
              <button type="button" onClick={spin} className="btn-outline press h-9 px-3 text-[13px]">
                Again
              </button>
              <button type="button" onClick={use} className="btn-brand press h-9 px-3.5 text-[13px]">
                {mode === 'builtin' ? 'Use' : 'Scrape'}
              </button>
            </div>
          ) : (
            <p className="pt-6 text-center text-[13px] text-muted">{spinning ? 'Spinning' : 'Press Spin'}</p>
          )}
        </div>
      </div>
    </div>
  )
}
