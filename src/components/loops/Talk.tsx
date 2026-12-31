import { useEffect, useRef, useState } from 'react'
import { clockOf } from '../../lib/replay/story'
import { useNow } from './useNow'

/** What was said in a run's talks, for as long as the page is open. It is never stored or sent. */
const tapes = new Map<string, string[]>()
export const tapeOf = (run: string, round: number): string[] => tapes.get(`${run}:${round}`) ?? []

type Mic = 'off' | 'on' | 'blocked'

/** Records one clip after another from the microphone. */
function useMic(onClip: (url: string) => void) {
  const [state, setState] = useState<Mic>('off')
  const stream = useRef<MediaStream | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const heard = useRef(onClip)
  heard.current = onClip

  const listen = () => {
    if (!stream.current) return
    const parts: Blob[] = []
    const next = new MediaRecorder(stream.current)
    next.ondataavailable = ({ data }) => parts.push(data)
    next.onstop = () => parts.length && heard.current(URL.createObjectURL(new Blob(parts, { type: next.mimeType })))
    next.start()
    recorder.current = next
  }
  /** Done when the clip has been handed over. */
  const cut = () =>
    new Promise<void>((resolve) => {
      const current = recorder.current
      recorder.current = null
      if (current?.state !== 'recording') return resolve()
      current.addEventListener('stop', () => resolve(), { once: true })
      current.stop()
    })
  const off = async () => {
    const handed = cut()
    for (const track of stream.current?.getTracks() ?? []) track.stop()
    stream.current = null
    await handed
  }
  useEffect(() => () => void off(), [])

  return {
    state,
    toggle: async () => {
      if (state === 'on') {
        setState('off')
        return off()
      }
      try {
        stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
        listen()
        setState('on')
      } catch {
        setState('blocked')
      }
    },
    /** Ends this clip and starts the next. */
    turn: () => {
      if (!stream.current) return
      void cut()
      listen()
    },
    off,
  }
}

const HAS_VOICE = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Asks each question with the browser's own voice, once somebody turns it on. */
function useVoice(question: string) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!on) return
    const words = new SpeechSynthesisUtterance(question)
    words.lang = 'en-US'
    speechSynthesis.speak(words)
    return () => speechSynthesis.cancel()
  }, [on, question])
  return { on, toggle: () => setOn((was) => !was) }
}

/** A talk, one question at a time, answered out loud. */
export function Talk({ id, round, questions, onDone }: { id: string; round: number; questions: string[]; onDone: (answers: number[]) => void }) {
  const [answers, setAnswers] = useState<number[]>([])
  const [since, setSince] = useState(() => Date.now())
  const now = useNow()
  const mic = useMic((url) => tapes.set(`${id}:${round}`, [...tapeOf(id, round), url]))
  const at = answers.length
  const last = at === questions.length - 1
  const voice = useVoice(questions[at])

  const next = async () => {
    const done = [...answers, Date.now() - since]
    if (last) {
      await mic.off()
      return onDone(done)
    }
    mic.turn()
    setAnswers(done)
    setSince(Date.now())
  }

  return (
    <section aria-label="The talk" className="loop-talk">
      <p className="text-[13px] font-semibold text-night-muted">
        Question {at + 1} of {questions.length}, out loud
      </p>
      <h2 key={at} className="loop-question">
        {questions[at]}
      </h2>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void next()} className="loop-go">
          {last ? 'End the round' : 'Next question'}
        </button>
        <button type="button" onClick={() => void mic.toggle()} aria-pressed={mic.state === 'on'} className="loop-soft">
          <i className="loop-rec" data-on={mic.state === 'on'} aria-hidden="true" />
          {mic.state === 'on' ? 'Recording' : 'Record my answers'}
        </button>
        {HAS_VOICE && (
          <button type="button" onClick={voice.toggle} aria-pressed={voice.on} className="loop-soft">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6.2v3.6h2.3L8 12.5v-9L4.8 6.2H2.5Z" />
              {voice.on && <path d="M10.4 6a3 3 0 0 1 0 4M12.2 4.2a5.5 5.5 0 0 1 0 7.6" />}
            </svg>
            {voice.on ? 'Asking out loud' : 'Ask me out loud'}
          </button>
        )}
        <span role="timer" className="ml-auto font-mono text-[22px] font-semibold tabular-nums tracking-[-0.02em]">
          {clockOf(Math.max(0, now - since))}
        </span>
      </div>
      <p className="mt-3 text-[13px] text-night-muted" aria-live="polite">
        {mic.state === 'blocked' ? 'The browser did not give us the microphone. You can still answer out loud.' : 'A recording stays in this tab. You can listen back at the end.'}
      </p>
    </section>
  )
}
