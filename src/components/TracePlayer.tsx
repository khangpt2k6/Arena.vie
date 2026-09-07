import { useEffect, useMemo, useState } from 'react'
import type { AnyVisualAdapter } from '../lib/visual/types'
import { foldTrace } from '../lib/visual/types'
import type { TestCase } from '../problems/types'

/**
 * Drives a visual over one sample case.
 *
 * The whole trace is folded up front, so every frame is already computed and
 * scrubbing backwards costs nothing. The adapter only draws; play state, case
 * selection and timing all live here so no visual has to reimplement them.
 */

const SPEEDS = [
  { label: '0.5x', ms: 1700 },
  { label: '1x', ms: 900 },
  { label: '2x', ms: 420 },
]

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M5 3.5v9l8-4.5-8-4.5z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M5 3.5h2.2v9H5zM8.8 3.5H11v9H8.8z" />
    </svg>
  )
}

function StepIcon({ back = false }: { back?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-4 w-4 ${back ? 'rotate-180' : ''}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M4 3.5v9l7-4.5-7-4.5zM11.5 3.5H13v9h-1.5z" />
    </svg>
  )
}

function RestartIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function TracePlayer({
  adapter,
  cases,
}: {
  adapter: AnyVisualAdapter
  cases: TestCase[]
}) {
  const [caseId, setCaseId] = useState(cases[0]?.id ?? '')
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  const active = cases.find((entry) => entry.id === caseId) ?? cases[0]
  const steps = useMemo(() => active?.steps ?? [], [active])
  const frames = useMemo(() => foldTrace(adapter, steps), [adapter, steps])

  const last = steps.length
  const clamped = Math.min(index, last)
  // Frame 0 is the opening state, so frame n was produced by command n - 1.
  const currentStep = clamped > 0 ? (steps[clamped - 1] ?? null) : null
  const previousState = clamped > 0 ? frames.states[clamped - 1] : null

  // Switching case restarts rather than landing mid way through a new trace.
  useEffect(() => {
    setIndex(0)
    setPlaying(false)
  }, [caseId])

  useEffect(() => {
    if (!playing) return
    if (clamped >= last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setIndex((value) => value + 1), SPEEDS[speed].ms)
    return () => window.clearTimeout(timer)
  }, [playing, clamped, last, speed])

  if (!active || steps.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
        This problem has no recorded sample trace to replay.
      </p>
    )
  }

  const View = adapter.View
  const atEnd = clamped >= last

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {cases.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface-alt px-3 py-2">
          <span className="mr-1 text-[11px] font-semibold text-ink-soft">Scenario</span>
          {cases.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setCaseId(entry.id)}
              className={`press rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                entry.id === active.id
                  ? 'bg-brand text-white'
                  : 'bg-surface text-ink-soft ring-1 ring-line hover:bg-brand-soft hover:text-brand-dark'
              }`}
            >
              {entry.name}
            </button>
          ))}
        </div>
      )}

      <div className="min-h-[240px] bg-linear-to-b from-surface-alt/60 to-surface px-4 py-5">
        <View state={frames.states[clamped]} step={currentStep} prev={previousState} />
      </div>

      <div className="border-t border-line bg-surface-alt px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (atEnd) setIndex(0)
              setPlaying(!playing)
            }}
            className="press grid h-8 w-8 place-items-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-dark"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setIndex(Math.max(0, clamped - 1))
            }}
            disabled={clamped === 0}
            className="press grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-surface disabled:opacity-30"
            aria-label="Previous command"
          >
            <StepIcon back />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setIndex(Math.min(last, clamped + 1))
            }}
            disabled={atEnd}
            className="press grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-surface disabled:opacity-30"
            aria-label="Next command"
          >
            <StepIcon />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setIndex(0)
            }}
            className="press grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-surface"
            aria-label="Restart"
          >
            <RestartIcon />
          </button>

          <input
            type="range"
            min={0}
            max={last}
            value={clamped}
            onChange={(event) => {
              setPlaying(false)
              setIndex(Number(event.target.value))
            }}
            className="mx-2 h-1 flex-1 cursor-pointer accent-brand"
            aria-label="Command"
          />

          <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-muted">
            {clamped}/{last}
          </span>

          <button
            type="button"
            onClick={() => setSpeed((value) => (value + 1) % SPEEDS.length)}
            className="press w-9 shrink-0 rounded-lg px-1 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:bg-surface"
          >
            {SPEEDS[speed].label}
          </button>
        </div>

        <div className="mt-2 flex min-h-[20px] flex-wrap items-baseline gap-x-3 gap-y-1">
          {currentStep ? (
            <>
              <span className="font-mono text-[12px] font-medium text-ink">
                {currentStep.cmd}
              </span>
              {currentStep.out.length > 0 && (
                <span className="font-mono text-[12px] text-easy">
                  → {currentStep.out.join(' · ')}
                </span>
              )}
            </>
          ) : (
            <span className="text-[11px] text-muted">Press play to run the scenario.</span>
          )}
        </div>
      </div>
    </div>
  )
}
