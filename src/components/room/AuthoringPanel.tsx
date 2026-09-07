import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addCase,
  deleteCase,
  nextOrdinal,
  saveAuthored,
  updateCase,
  useAuthored as setRoomUsesAuthored,
} from '../../lib/room/problem'
import type { AuthoredCase } from '../../lib/room/problem'
import type { AuthoredState } from './useAuthoredProblem'
import { readUsesCustom } from './useAuthoredProblem'
import { AuthoredStatement } from './AuthoredStatement'

/**
 * Where the interviewer writes the problem.
 *
 * Twenty six built in problems is a library, not a syllabus. An interviewer
 * who wants to ask their own question should not have to pick the nearest
 * built in one and talk around it, so this panel is the whole path: switch the
 * room onto your own problem, write the statement, write the cases, mark the
 * ones the candidate must not see, and look at exactly what they will read.
 *
 * Writes are debounced. Every keystroke going to Postgres would be one row
 * update per character and one realtime event per character into every other
 * seat, which is how you make a candidate's statement panel flicker.
 */

interface Props {
  roomId: string
  state: AuthoredState
  /** The built in problem the room would fall back to, for the mode switch. */
  builtinTitle: string | null
  /** Drops the starter into the shared document, replacing what is there. */
  onSeedStarter: (starter: string) => void
  onClose: () => void
}

const SAVE_DELAY_MS = 700

/**
 * A textarea that saves a little after you stop typing.
 *
 * Incoming values are adopted only while this field is clean, so a realtime
 * echo of your own save, or a poll landing mid sentence, cannot yank the
 * cursor out of what you are writing.
 */
function useDraft(remote: string, commit: (value: string) => void, delay = SAVE_DELAY_MS) {
  const [value, setValue] = useState(remote)
  const dirty = useRef(false)
  const pending = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef(commit)
  latest.current = commit

  useEffect(() => {
    if (!dirty.current) setValue(remote)
  }, [remote])

  const set = useCallback(
    (next: string) => {
      dirty.current = true
      pending.current = next
      setValue(next)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        timer.current = null
        pending.current = null
        dirty.current = false
        latest.current(next)
      }, delay)
    },
    [delay],
  )

  // Closing the panel a third of a second after a keystroke must not lose it.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
        if (pending.current !== null) latest.current(pending.current)
      }
    },
    [],
  )

  return [value, set] as const
}

type Save = { state: 'idle' } | { state: 'busy' } | { state: 'done' } | { state: 'bad'; why: string }

/**
 * One place for the outcome of every write on the panel.
 *
 * The database refuses an owner only write from a seat that is not the owner,
 * which is correct and has to be visible: a panel that silently swallows the
 * refusal teaches the interviewer that their edits landed when they did not.
 */
function useSaver(): [Save, (job: () => Promise<void>) => Promise<void>, () => void] {
  const [save, setSave] = useState<Save>({ state: 'idle' })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const run = useCallback(async (job: () => Promise<void>) => {
    if (timer.current) clearTimeout(timer.current)
    setSave({ state: 'busy' })
    try {
      await job()
      setSave({ state: 'done' })
      timer.current = setTimeout(() => setSave({ state: 'idle' }), 1600)
    } catch (error) {
      setSave({ state: 'bad', why: (error as Error).message })
    }
  }, [])

  const clear = useCallback(() => setSave({ state: 'idle' }), [])
  return [save, run, clear]
}

export function AuthoringPanel({
  roomId,
  state,
  builtinTitle,
  onSeedStarter,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [save, run, clearSave] = useSaver()
  const { problem, cases, counts } = state

  const [title, setTitle] = useDraft(problem?.title ?? '', (value) =>
    void run(() => saveAuthored(roomId, { title: value })),
  )
  const [statement, setStatement] = useDraft(problem?.statement ?? '', (value) =>
    void run(() => saveAuthored(roomId, { statement: value })),
  )
  const [starter, setStarter] = useDraft(problem?.starter ?? '', (value) =>
    void run(() => saveAuthored(roomId, { starter: value })),
  )

  const add = () =>
    void run(() =>
      addCase(roomId, {
        // From the rows this seat can see, which for the owner is all of them.
        // The unique (room_id, ordinal) constraint is never a guess.
        ordinal: nextOrdinal(cases),
        name: `Case ${cases.length + 1}`,
        input: '',
        expected: '',
        hidden: false,
      }),
    )

  const header = (
    <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-2">
      <span className="shrink-0 text-muted" aria-hidden>
        <PenIcon />
      </span>
      <h2 className="room-eyebrow shrink-0 text-muted">Author</h2>
      <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-surface-alt p-0.5">
        {(['write', 'preview'] as const).map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => setTab(entry)}
            aria-pressed={tab === entry}
            className={`press room-focus rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${
              tab === entry ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(31_35_40/0.1)]' : 'text-muted hover:text-ink'
            }`}
          >
            {entry}
          </button>
        ))}
      </div>
      <span className="ml-auto shrink-0">
        <SaveMark save={save} />
      </span>
      <button
        type="button"
        onClick={onClose}
        className="press room-focus shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-surface-alt hover:text-ink"
      >
        Done
      </button>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-surface">
      {header}

      {save.state === 'bad' && (
        <div className="shrink-0 border-b border-hard/30 bg-hard/5 px-3 py-2">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0 text-hard" aria-hidden>
              <BangIcon />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#c4302c]">That edit did not save</p>
              <p className="mt-0.5 font-mono text-[11px] leading-5 break-words text-ink-soft">
                {save.why}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-muted">
                Only the seat that created the room may write the problem. Everything below is
                still your local text, so nothing you typed is lost.
              </p>
            </div>
            <button
              type="button"
              onClick={clearSave}
              aria-label="Dismiss"
              className="press room-focus ml-auto shrink-0 rounded px-1 text-[11px] text-muted hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {tab === 'preview' ? (
        <div className="min-h-0 flex-1">
          <AuthoredStatement
            problem={{ title, statement, starter }}
            cases={cases}
            counts={counts}
            ready
            preview
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <ModeSwitch
            roomId={roomId}
            on={state.enabled}
            builtinTitle={builtinTitle}
            run={run}
          />

          <div className="mt-4 space-y-3">
            <Field label="Title" hint="Shown on the statement panel and on the verdict.">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Merge two billing periods"
                className="room-focus w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-[13px] text-ink outline-none focus:border-brand focus:bg-surface"
              />
            </Field>

            <Field
              label="Statement"
              hint="Plain text. # heading, **bold**, `code`, ``` fences, - lists."
            >
              <textarea
                value={statement}
                onChange={(event) => setStatement(event.target.value)}
                spellCheck
                rows={12}
                placeholder={
                  'Read two integers from stdin, one per line.\n\nPrint their sum.\n\n- The input always has exactly two lines\n- Both fit in 64 bits'
                }
                className="room-focus w-full resize-y rounded-lg border border-line bg-surface-alt px-3 py-2 text-[13px] leading-6 text-ink outline-none focus:border-brand focus:bg-surface"
              />
            </Field>

            <Field
              label="Starter code"
              hint="What you want in the editor when the candidate arrives."
            >
              <textarea
                value={starter}
                onChange={(event) => setStarter(event.target.value)}
                spellCheck={false}
                rows={6}
                placeholder={'import sys\n\ndef main() -> None:\n    ...\n\nmain()'}
                className="room-focus w-full resize-y rounded-lg border border-line bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink outline-none focus:border-brand focus:bg-surface"
              />
              <button
                type="button"
                onClick={() => onSeedStarter(starter)}
                disabled={!starter.trim()}
                title="Replaces whatever is in the shared editor right now"
                className="press room-focus mt-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-40"
              >
                Put this in the shared editor
              </button>
            </Field>
          </div>

          <section className="mt-5">
            <div className="flex items-center gap-2 border-b border-line pb-1.5">
              <h3 className="room-eyebrow text-muted">Cases</h3>
              <span className="text-[11px] tabular-nums text-muted">
                {counts.visible} shown · {counts.hidden} hidden
              </span>
              <button
                type="button"
                onClick={add}
                className="press room-focus ml-auto flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-surface-alt"
              >
                <PlusIcon />
                Add case
              </button>
            </div>

            {cases.length === 0 ? (
              <p className="mt-2.5 max-w-[54ch] text-[11px] leading-5 text-muted">
                No cases yet, so Submit has nothing to grade against. A case is stdin in and
                expected stdout out. Mark a case hidden and the candidate can neither read it nor
                run it, which is the point of a hidden case: grading happens in the browser of
                whoever pressed the button.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {cases.map((entry, index) => (
                  <CaseEditor key={entry.id} entry={entry} index={index} run={run} />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function ModeSwitch({
  roomId,
  on,
  builtinTitle,
  run,
}: {
  roomId: string
  on: boolean
  builtinTitle: string | null
  run: (job: () => Promise<void>) => Promise<void>
}) {
  /**
   * Flip the switch, then check it actually flipped.
   *
   * An update that matches no row is not an error in Postgres, so a seat that
   * does not own the room gets a success and no change. Reading it back is the
   * difference between the panel telling the truth and the panel agreeing with
   * whoever pressed the button.
   */
  const flip = (next: boolean) =>
    void run(async () => {
      await setRoomUsesAuthored(roomId, next)
      if ((await readUsesCustom(roomId)) !== next) {
        throw new Error(
          'The room did not change. Only the seat that created it may switch which problem it runs.',
        )
      }
    })

  return (
    <fieldset>
      <legend className="room-eyebrow text-muted">What this room is running</legend>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
        <ModeCard
          on={!on}
          onClick={() => flip(false)}
          title="A built in problem"
          body={builtinTitle ? `Currently ${builtinTitle}.` : 'Nothing loaded, blank editor.'}
        />
        <ModeCard
          on={on}
          onClick={() => flip(true)}
          title="My own problem"
          body="The statement and cases below, graded on stdout."
        />
      </div>
    </fieldset>
  )
}

function ModeCard({
  on,
  onClick,
  title,
  body,
}: {
  on: boolean
  onClick: () => void
  title: string
  body: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="authoring-mode press room-focus"
      data-on={on}
    >
      <span className="authoring-mode-tick" aria-hidden>
        {on && <TickIcon />}
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-muted">{body}</span>
      </span>
    </button>
  )
}

function CaseEditor({
  entry,
  index,
  run,
}: {
  entry: AuthoredCase
  index: number
  run: (job: () => Promise<void>) => Promise<void>
}) {
  const [armed, setArmed] = useState(false)
  const [name, setName] = useDraft(entry.name, (value) =>
    void run(() => updateCase(entry.id, { name: value })),
  )
  const [input, setInput] = useDraft(entry.input, (value) =>
    void run(() => updateCase(entry.id, { input: value })),
  )
  const [expected, setExpected] = useDraft(entry.expected, (value) =>
    void run(() => updateCase(entry.id, { expected: value })),
  )

  return (
    <li className="rounded-lg border border-line" data-hidden={entry.hidden}>
      <div className="flex items-center gap-2 border-b border-line bg-surface-alt px-2 py-1.5">
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted">
          {String(index + 1).padStart(2, '0')}
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label={`Name of case ${index + 1}`}
          placeholder={`Case ${entry.ordinal}`}
          className="room-focus min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-[12px] font-medium text-ink outline-none hover:border-line focus:border-brand focus:bg-surface"
        />
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted">
          <input
            type="checkbox"
            checked={entry.hidden}
            onChange={(event) =>
              void run(() => updateCase(entry.id, { hidden: event.target.checked }))
            }
            className="room-focus h-3.5 w-3.5 accent-[#1f2328]"
          />
          Hidden
        </label>
        {armed ? (
          <span className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void run(() => deleteCase(entry.id))}
              className="press room-focus rounded px-1.5 py-0.5 text-[11px] font-semibold text-[#c4302c] hover:bg-hard/10"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setArmed(false)}
              className="press room-focus rounded px-1 py-0.5 text-[11px] text-muted hover:text-ink"
            >
              Keep
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setArmed(true)}
            title="Delete this case"
            aria-label={`Delete case ${index + 1}`}
            className="press room-focus grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-hard/10 hover:text-hard"
          >
            <BinIcon />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 p-2 lg:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-[10px] font-medium tracking-wide text-muted uppercase">
            Input, stdin
          </span>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            rows={3}
            className="room-focus w-full resize-y rounded border border-line bg-surface-alt px-2 py-1.5 font-mono text-[11px] leading-5 text-ink outline-none focus:border-brand focus:bg-surface"
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[10px] font-medium tracking-wide text-muted uppercase">
            Expected, stdout
          </span>
          <textarea
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
            spellCheck={false}
            rows={3}
            className="room-focus w-full resize-y rounded border border-line bg-surface-alt px-2 py-1.5 font-mono text-[11px] leading-5 text-ink outline-none focus:border-brand focus:bg-surface"
          />
        </label>
      </div>

      {entry.hidden && (
        <p className="border-t border-line px-2 py-1 text-[10px] leading-4 text-muted">
          The candidate cannot read this case, so their Submit reports it as not run.
        </p>
      )}
    </li>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[12px] font-semibold text-ink">{label}</span>
        <span className="text-[11px] text-muted">{hint}</span>
      </span>
      {children}
    </label>
  )
}

function SaveMark({ save }: { save: Save }) {
  if (save.state === 'busy') {
    return (
      <span className="flex items-center gap-1 text-[11px] text-muted">
        <span className="room-dot" data-state="wait" aria-hidden />
        Saving
      </span>
    )
  }
  if (save.state === 'done') {
    return (
      <span className="animate-fade-up flex items-center gap-1 text-[11px] font-medium text-[#0f766e]">
        <TickIcon />
        Saved
      </span>
    )
  }
  if (save.state === 'bad') {
    return <span className="text-[11px] font-semibold text-[#c4302c]">Not saved</span>
  }
  return <span className="text-[11px] text-muted">Saves as you type</span>
}

function PenIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.6 2.6l2.8 2.8L6 12.8H3.2v-2.8z" />
      <path d="M9.2 4l2.8 2.8" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M8 3.4v9.2M3.4 8h9.2" />
    </svg>
  )
}

function BinIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.4 4.8h9.2M6.4 4.8V3.4h3.2v1.4" />
      <path d="M4.6 4.8l.5 7.4h5.8l.5-7.4" />
    </svg>
  )
}

function TickIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 8.5 6.4 11.4 12.5 4.8" />
    </svg>
  )
}

function BangIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </svg>
  )
}
