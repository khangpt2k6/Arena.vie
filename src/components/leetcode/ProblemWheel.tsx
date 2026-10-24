import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { problems, roomReady } from '../../problems'
import { Segmented } from '../ui/Segmented'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { shuffleRun } from '../../lib/shuffle'
import './leetcode.css'

export type LeetDifficulty = 'EASY' | 'MEDIUM' | 'HARD'
type Mode = 'builtin' | 'leetcode'
type Tone = 'easy' | 'medium' | 'hard'

interface Entry {
  key: string
  title: string
  tone: Tone
}

/*
 * A slot reel rather than a wheel. With every built-in problem on it the wheel
 * had a hundred slivers and no readable label, so the pool now flashes past
 * one title at a time: quick at first, then slowing on a cubic so the last few
 * can be read before it stops on the pick.
 */
const STEPS = 22
const FAST_MS = 35
const SLOW_MS = 300
// One reel row. The strip is three rows tall and the slide is one row.
const ROW = 52

const BUILTIN: Entry[] = problems.filter(roomReady).map((problem) => ({
  key: problem.slug,
  title: problem.title,
  tone: problem.difficulty.toLowerCase() as Tone,
}))

const TONES: Tone[] = ['easy', 'medium', 'hard']
const LEET: Entry[] = TONES.map((tone) => {
  const label = tone[0].toUpperCase() + tone.slice(1)
  return { key: tone, title: `Random ${label}`, tone }
})

const TONE_TEXT: Record<Tone, string> = { easy: 'text-easy', medium: 'text-medium', hard: 'text-hard' }

function idleReel(count: number): number[] {
  return shuffleRun(count, Math.floor(Math.random() * count), 2)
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
  const entries = mode === 'builtin' ? BUILTIN : LEET
  const count = entries.length
  // The reel is a list of entry indices and `pos` is the one in the window.
  const [reel, setReel] = useState<number[]>(() => idleReel(BUILTIN.length))
  const [pos, setPos] = useState(1)
  const [gap, setGap] = useState(SLOW_MS)
  const [spinning, setSpinning] = useState(false)
  const [landed, setLanded] = useState<number | null>(null)
  const timer = useRef(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !spinning) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spinning, onClose])

  const spin = () => {
    if (spinning) return
    // The pick is made first; the reel only travels to it.
    const pick = Math.floor(Math.random() * count)
    // Keep the two rows already showing so the first step slides on from them.
    const next = [reel[pos - 1], reel[pos], ...shuffleRun(count, pick, STEPS, reel[pos])]
    const stop = next.length - 2
    setReel(next)
    setLanded(null)
    if (reduced) {
      setPos(stop)
      setLanded(pick)
      return
    }
    setSpinning(true)
    setPos(1)
    let at = 1
    const advance = () => {
      at += 1
      setPos(at)
      if (at === stop) {
        setSpinning(false)
        setLanded(pick)
        return
      }
      const t = (at - 1) / (stop - 1)
      const wait = FAST_MS + SLOW_MS * t * t * t
      setGap(wait)
      timer.current = window.setTimeout(advance, wait)
    }
    setGap(FAST_MS)
    timer.current = window.setTimeout(advance, FAST_MS)
  }

  const switchMode = (next: Mode) => {
    if (spinning) return
    setMode(next)
    setReel(idleReel(next === 'builtin' ? BUILTIN.length : LEET.length))
    setPos(1)
    setLanded(null)
  }

  const use = () => {
    if (landed === null) return
    const entry = entries[landed]
    if (mode === 'builtin') onPickBuiltin(entry.key)
    else onPickLeetCode(entry.tone.toUpperCase() as LeetDifficulty)
  }

  const result = landed !== null && !spinning ? entries[landed] : null
  const rows = [reel[pos - 1], reel[pos], reel[pos + 1]].map((index) => entries[index] ?? entries[0])
  // The slide can never be longer than the gap, or the next step would cut it.
  const strip = { '--reel-row': `${ROW}px`, '--reel-ms': `${Math.min(gap, 140)}ms` } as CSSProperties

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
          <h2 id="wheel-title" className="text-[16px] font-bold text-ink">Lucky draw</h2>
          <Segmented
            className="ml-auto"
            label="Draw pool"
            value={mode}
            onChange={switchMode}
            options={[
              { value: 'builtin', label: 'Built-in' },
              { value: 'leetcode', label: 'LeetCode' },
            ]}
          />
        </div>

        {/* The reel repeats the result in motion, so the live region below is what a screen reader hears. */}
        <div
          aria-hidden="true"
          className="lc-reel-mask relative mt-5 overflow-hidden rounded-2xl border border-line bg-surface-alt"
          style={{ height: ROW * 3 }}
        >
          <span
            key={result ? `land-${pos}` : 'window'}
            className={`absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-xl border bg-surface shadow-card ${result ? 'lc-reel-land border-2' : 'border-line-strong'}`}
            style={{ height: ROW, borderColor: result ? `var(--color-${result.tone})` : undefined }}
          />
          <div key={pos} className={`relative ${spinning ? 'lc-reel-step' : ''} ${spinning && gap < 80 ? 'lc-reel-blur' : ''}`} style={strip}>
            {rows.map((entry, row) => (
              <div key={row} className="flex items-center justify-center px-7" style={{ height: ROW }}>
                <span
                  className={
                    row === 1
                      ? `truncate text-[17px] font-bold ${result ? TONE_TEXT[entry.tone] : 'text-ink'}`
                      : 'truncate text-[13px] font-medium text-muted opacity-60'
                  }
                >
                  {entry.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 min-h-[64px]" aria-live="polite">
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
            <button
              type="button"
              onClick={spin}
              disabled={spinning}
              className="btn-brand press h-11 w-full text-[14px] disabled:opacity-80"
            >
              {spinning ? 'Shuffling' : 'Shuffle'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
