import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { highlightPython } from '../../lib/highlight'
import { runProof } from '../../lib/queue/proof'
import type { Proof } from '../../lib/queue/proof'
import { SYNTAX, TOKEN_IDS } from '../../lib/syntaxPalette'
import type { DiffPuzzle } from '../../problems/diffs/types'

/** The terminal is dark in both themes, so its code keeps the dark palette. */
const DARK_CODE = Object.fromEntries(TOKEN_IDS.map((id) => [`--hl-${id}`, SYNTAX.dark[id]])) as CSSProperties

/** The pause before each result: what came back, what the ask calls for, what the fix gives. */
const BEATS = [140, 520, 360]
/** How long the answer waits for a Python that is still on its way. */
const PATIENCE = 1500

/** How much of a text has been typed. All of it at once when there is no reason to wait. */
function useTyped(text: string, still: boolean): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (still) return
    const started = performance.now() + 420
    const pace = Math.min(900, Math.max(300, text.length * 17)) / text.length
    let frame = requestAnimationFrame(function type(now) {
      const next = Math.min(text.length, Math.max(0, Math.floor((now - started) / pace)))
      setCount(next)
      if (next < text.length) frame = requestAnimationFrame(type)
    })
    return () => cancelAnimationFrame(frame)
  }, [still, text])
  return still ? text.length : count
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <p className="q-row" data-tone={tone} data-size={value.length > 30 ? 'long' : value.length > 17 ? 'medium' : undefined}>
      <span>{label}</span>
      <code>{value}</code>
    </p>
  )
}

/**
 * The proof: one line of Python, run here and now on the code as Rook wrote
 * it. It types itself, the result lands, and then what the ask calls for
 * lands under it and settles who was right.
 */
export function Terminal({ puzzle, hurry, onDone }: { puzzle: DiffPuzzle; /** Skips to the end. */ hurry: boolean; onDone: () => void }) {
  const { setup, call, want } = puzzle.proof
  const still = useReducedMotion() || hurry
  const typed = useTyped(call, still)
  const [loaded, setLoaded] = useState(false)
  const [proof, setProof] = useState<Proof | null>(null)
  const [beat, setBeat] = useState(0)
  const beats = puzzle.verdict === 'reject' ? 3 : 2
  const ready = typed === call.length

  useEffect(() => {
    let live = true
    void runProof(puzzle, () => live && setLoaded(true)).then((result) => live && setProof(result))
    return () => {
      live = false
    }
  }, [puzzle])

  useEffect(() => {
    if (!ready || !proof || beat >= beats) return
    if (still) return setBeat(beats)
    const timer = setTimeout(() => setBeat(beat + 1), BEATS[beat])
    return () => clearTimeout(timer)
  }, [beat, beats, proof, ready, still])

  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => done.current(), still ? 0 : beat >= beats ? 420 : PATIENCE)
    return () => clearTimeout(timer)
  }, [beat, beats, ready, still])

  // It scrolls as one, like any terminal, and its end stays in view while the results come in and the answer takes room.
  const log = useRef<HTMLDivElement>(null)
  const out = useRef<HTMLDivElement>(null)
  const [cut, setCut] = useState(false)
  useEffect(() => {
    const watch = new ResizeObserver(() => log.current?.scrollTo(0, log.current.scrollHeight))
    for (const box of [log.current, out.current]) if (box) watch.observe(box)
    return () => watch.disconnect()
  }, [])

  const tone = beat < 2 || !proof ? undefined : proof.rook === want ? 'good' : 'bad'
  return (
    <div className="q-term" style={DARK_CODE}>
      <div ref={log} className="q-log" data-cut={cut} onScroll={(event) => setCut(event.currentTarget.scrollTop > 0)}>
        {setup.trim() && <pre className="q-setup" dangerouslySetInnerHTML={{ __html: highlightPython(setup.trimEnd()) }} />}
        <p className="q-typed">
          <i aria-hidden="true">&gt;&gt;&gt;</i>
          <code aria-label={call}>
            <span dangerouslySetInnerHTML={{ __html: highlightPython(call.slice(0, typed)) }} />
            {!ready && <span className="q-caret" />}
            <span className="q-untyped">{call.slice(typed)}</span>
          </code>
        </p>
        <div ref={out} className="q-out" style={{ '--rows': beats } as CSSProperties}>
          <div className="q-rows">
            {ready && !proof && <p className="q-waiting">{loaded ? 'Running.' : 'Python is still loading. The result lands here.'}</p>}
            {proof && beat >= 1 && <Row label="Rook's code gives" value={proof.rook} tone={tone} />}
            {proof && beat >= 2 && <Row label="The ask calls for" value={want} tone="good" />}
            {proof && beat >= 3 && <Row label="With the fix" value={proof.fixed ?? want} tone="good" />}
          </div>
          <p className="q-ran">
            {proof && beat >= beats && (proof.ms === null ? (proof.note ?? 'Python did not load here. These are recorded results.') : `Ran in your browser in ${Math.max(1, Math.round(proof.ms))} ms`)}
          </p>
        </div>
      </div>
    </div>
  )
}
