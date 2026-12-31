import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  addCase,
  addCases,
  deleteAllCases,
  deleteCase,
  nextOrdinal,
  saveAuthored,
  updateCase,
} from '../../lib/room/problem'
import type { AuthoredCase } from '../../lib/room/problem'
import { pairFiles, parseCases } from '../../lib/room/importCases'
import type { ImportResult } from '../../lib/room/importCases'
import type { AuthoredState } from './useAuthoredProblem'
import { setUsesCustom } from './useAuthoredProblem'
import { AuthoredStatement } from './AuthoredStatement'

/**
 * Where the interviewer writes the problem.
 *
 * Twenty six built-in problems is a library, not a syllabus. An interviewer
 * who wants to ask their own question should not have to pick the nearest
 * built-in one and talk around it, so this panel is the whole path: switch the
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
  /** The built-in problem the room would fall back to, for the mode switch. */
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
  const [importing, setImporting] = useState(false)
  const [syntax, setSyntax] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const statementId = useId()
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

  /**
   * Done, unless that would leave the problem nowhere.
   *
   * The left pane shows the authored problem only while the room is on
   * Custom. Written on a room still set to Built-in, the statement vanished
   * the moment the panel closed and nobody, the interviewer included, could
   * see it. So a draft that is not live asks first.
   */
  const hasDraft = Boolean(statement.trim() || cases.length)
  const done = () => {
    if (!state.enabled && hasDraft) setLeaving(true)
    else onClose()
  }
  const show = (then?: () => void) =>
    void run(async () => {
      await setUsesCustom(roomId, true)
      setLeaving(false)
      then?.()
    })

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
    // The panel's header is chrome, so it takes the control tone and needs no
    // rule under it. The write and preview switch is a recessed well with the
    // chosen side raised to white: a tone step, not a shadow.
    <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 bg-surface-alt px-3 py-2">
      <span className="shrink-0 text-muted" aria-hidden>
        <PenIcon />
      </span>
      <h2 className="shrink-0 text-[12px] font-semibold text-ink">Author</h2>
      <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-(--room-inset) p-0.5">
        {(['write', 'preview'] as const).map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => setTab(entry)}
            aria-pressed={tab === entry}
            className={`press room-focus rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${
              tab === entry ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {entry}
          </button>
        ))}
      </div>
      <span className="ml-auto shrink-0">
        <SaveMark save={save} />
      </span>
      {/* Whether the candidate can see this is the one thing about the panel
          that must never be missed, so it gets the aurora: the fill while it
          is still a draft, because putting it in the room is the action this
          panel exists for, and the live mark once it is there. */}
      {state.enabled ? (
        <span className="room-live-mark shrink-0">
          <span className="room-dot" data-state="live" aria-hidden />
          Live in room
        </span>
      ) : (
        <button
          type="button"
          onClick={() => show()}
          disabled={!hasDraft}
          title={hasDraft ? 'Show this problem to the candidate' : 'Write a statement or a case first'}
          className="room-primary press room-focus shrink-0 px-2.5! py-1! text-[11px]!"
        >
          <EyeIcon />
          Show to candidate
        </button>
      )}
      <button
        type="button"
        onClick={done}
        className="press room-focus shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-(--room-hover) hover:text-ink"
      >
        Done
      </button>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-(--room-reading)">
      {header}

      {leaving && (
        <div className="shrink-0 border-b border-line bg-surface px-3 py-2.5">
          <p className="text-[12px] font-semibold text-ink">This problem is not showing in the room</p>
          <p className="mt-0.5 text-[11px] leading-5 text-muted">
            The room is on {builtinTitle ?? 'a blank editor'}, so the candidate sees no statement
            and no cases. Switch it to your problem?
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => show(onClose)}
              className="room-primary press room-focus px-2.5! py-1! text-[11px]!"
            >
              <EyeIcon />
              Show it and close
            </button>
            <button
              type="button"
              onClick={onClose}
              className="press room-focus rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-soft hover:bg-(--room-hover)"
            >
              Keep as a draft
            </button>
            <button
              type="button"
              onClick={() => setLeaving(false)}
              className="press room-focus rounded-lg px-2 py-1 text-[11px] font-medium text-muted hover:text-ink"
            >
              Keep editing
            </button>
          </div>
        </div>
      )}

      {save.state === 'bad' && (
        <div className="shrink-0 border-b border-hard/30 bg-hard/5 px-3 py-2">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0 text-hard" aria-hidden>
              <BangIcon />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-grade-fail">Not saved</p>
              <p className="mt-0.5 font-mono text-[11px] leading-5 break-words text-ink-soft">
                {save.why}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-muted">Only the host can edit.</p>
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
            <Field label="Title">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Merge two billing periods"
                className="room-field px-3 py-2 text-[13px]"
              />
            </Field>

            {/* Not a Field: the Markdown button would become the label's
                control, and a click on the word Statement would press it. */}
            <div>
              <div className="mb-1 flex items-center gap-2">
                <label htmlFor={statementId} className="text-[12px] font-semibold text-ink">
                  Statement
                </label>
                <button
                  type="button"
                  onClick={() => setSyntax((open) => !open)}
                  aria-expanded={syntax}
                  title="Markdown formatting"
                  className="press room-focus ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted hover:bg-(--room-hover) hover:text-ink"
                >
                  <MarkdownIcon />
                  Markdown supported
                </button>
              </div>
              {syntax && <MarkdownSheet onPreview={() => setTab('preview')} />}
              <textarea
                id={statementId}
                value={statement}
                onChange={(event) => setStatement(event.target.value)}
                spellCheck
                rows={12}
                placeholder={
                  'Read two ints from stdin, print their sum.\n\n## Input\nOne line: `a b`\n\n## Constraints\n- 1 <= a, b <= 10^9'
                }
                className="room-field resize-y px-3 py-2 text-[13px] leading-6"
              />
            </div>

            <Field label="Starter code">
              <textarea
                value={starter}
                onChange={(event) => setStarter(event.target.value)}
                spellCheck={false}
                rows={6}
                placeholder={'import sys\n\ndef main() -> None:\n    ...\n\nmain()'}
                className="room-field resize-y px-3 py-2 font-mono text-[12px] leading-5"
              />
              <button
                type="button"
                onClick={() => onSeedStarter(starter)}
                disabled={!starter.trim()}
                title="Replaces editor contents"
                className="press room-focus mt-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-soft hover:bg-(--room-hover) disabled:opacity-40"
              >
                Load into editor
              </button>
            </Field>
          </div>

          <section className="mt-5">
            <div className="flex items-center gap-2 border-b border-line pb-1.5">
              <h3 className="text-[12px] font-semibold text-ink">Cases</h3>
              <span className="text-[11px] tabular-nums text-muted">
                {counts.visible} shown · {counts.hidden} hidden
              </span>
              <span className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setImporting((open) => !open)}
                  aria-expanded={importing}
                  className="press room-focus flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-(--room-hover)"
                >
                  <ImportIcon />
                  Import
                </button>
                <button
                  type="button"
                  onClick={add}
                  className="press room-focus flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-(--room-hover)"
                >
                  <PlusIcon />
                  Add case
                </button>
              </span>
            </div>

            {importing && (
              <ImportCases roomId={roomId} existing={cases} run={run} onClose={() => setImporting(false)} />
            )}

            {cases.length === 0 ? (
              !importing && <p className="mt-2.5 text-[11px] leading-5 text-muted">No cases yet.</p>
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
  const flip = (next: boolean) => void run(() => setUsesCustom(roomId, next))

  return (
    <fieldset>
      <legend className="text-[12px] font-semibold text-ink">Problem</legend>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
        <ModeCard
          on={!on}
          onClick={() => flip(false)}
          title="Built-in"
          body={builtinTitle ?? 'Blank editor'}
        />
        <ModeCard
          on={on}
          onClick={() => flip(true)}
          title="Custom"
          body={on ? 'Shown in the room' : 'The problem below. Not shown yet'}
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
  body?: string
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
        {body && <span className="mt-0.5 block text-[11px] leading-4 text-muted">{body}</span>}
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
            className="room-focus h-3.5 w-3.5 accent-ink"
          />
          Hidden
        </label>
        {armed ? (
          <span className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void run(() => deleteCase(entry.id))}
              className="press room-focus rounded px-1.5 py-0.5 text-[11px] font-semibold text-grade-fail hover:bg-hard/10"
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
            title="Delete case"
            aria-label={`Delete case ${index + 1}`}
            className="press room-focus grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-hard/10 hover:text-hard"
          >
            <BinIcon />
          </button>
        )}
      </div>

      {/* Named as the console names them, so the case the interviewer writes
          and the case the candidate reads use the same two words. */}
      <div className="grid grid-cols-1 gap-2 p-2 lg:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-medium text-muted">Input</span>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            spellCheck={false}
            rows={3}
            className="room-field resize-y rounded-md px-2 py-1.5 font-mono text-[11px] leading-5"
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-medium text-muted">Expected output</span>
          <textarea
            value={expected}
            onChange={(event) => setExpected(event.target.value)}
            spellCheck={false}
            rows={3}
            className="room-field resize-y rounded-md px-2 py-1.5 font-mono text-[11px] leading-5"
          />
        </label>
      </div>

    </li>
  )
}

const IMPORT_PLACEHOLDER = `Input:
2 3
Output:
5

Input:
10 -4
Output:
6`

/**
 * Paste many cases at once, or drop the case files a judge exports.
 *
 * What was read is shown before anything is written, so a paste that split
 * wrong is caught here and not after thirty bad rows land in every seat.
 */
function ImportCases({
  roomId,
  existing,
  run,
  onClose,
}: {
  roomId: string
  existing: AuthoredCase[]
  run: (job: () => Promise<void>) => Promise<void>
  onClose: () => void
}) {
  const [source, setSource] = useState('')
  const [fromFiles, setFromFiles] = useState<{ result: ImportResult; names: string } | null>(null)
  const [hidden, setHidden] = useState(false)
  const [replace, setReplace] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const parsed = useMemo(() => fromFiles?.result ?? parseCases(source), [fromFiles, source])

  const readFiles = async (list: FileList | null) => {
    if (!list?.length) return
    const files = await Promise.all(
      [...list].map(async (file) => ({ name: file.webkitRelativePath || file.name, text: await file.text() })),
    )
    const paired = pairFiles(files)
    if (paired) {
      setFromFiles({ result: paired, names: `${files.length} files` })
      setSource('')
    } else {
      // One cases.json or cases.txt reads exactly as if it had been pasted.
      setFromFiles(null)
      setSource(files.map((file) => file.text).join('\n\n'))
    }
  }

  const commit = () =>
    void run(async () => {
      const keep = replace ? [] : existing
      if (replace) await deleteAllCases(roomId)
      await addCases(
        roomId,
        parsed.cases.map((entry, index) => ({
          name: entry.name || `Case ${keep.length + index + 1}`,
          input: entry.input,
          expected: entry.expected,
          hidden: entry.hidden || hidden,
        })),
        nextOrdinal(keep),
      )
      onClose()
    })

  const count = parsed.cases.length
  const from = { json: 'JSON', blocks: 'Input/Output blocks', files: fromFiles?.names ?? 'files' }

  return (
    <div className="mt-2 rounded-lg border border-line bg-surface p-2.5">
      {fromFiles ? (
        <div className="flex items-center gap-2 rounded-md bg-surface-alt px-2.5 py-2 text-[12px] text-ink-soft">
          <FileIcon />
          <span className="min-w-0 flex-1 truncate">Paired {fromFiles.names} by number</span>
          <button
            type="button"
            onClick={() => setFromFiles(null)}
            className="press room-focus rounded px-1 text-[11px] text-muted hover:text-ink"
          >
            Clear
          </button>
        </div>
      ) : (
        <textarea
          value={source}
          onChange={(event) => setSource(event.target.value)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            if (!event.dataTransfer.files.length) return
            event.preventDefault()
            void readFiles(event.dataTransfer.files)
          }}
          spellCheck={false}
          rows={8}
          autoFocus
          aria-label="Cases to import"
          placeholder={IMPORT_PLACEHOLDER}
          className="room-field resize-y rounded-md px-2.5 py-2 font-mono text-[11px] leading-5"
        />
      )}

      <p className="mt-1.5 text-[11px] leading-5 text-muted">
        Paste <span className="font-medium text-ink-soft">Input:</span> /{' '}
        <span className="font-medium text-ink-soft">Output:</span> blocks, LeetCode or HackerRank
        examples, or JSON like <code className="font-mono text-[10.5px] text-ink-soft">[{'{'}"input", "expected"{'}'}]</code>.
        HackerRank <code className="font-mono text-[10.5px] text-ink-soft">input00.txt</code> /{' '}
        <code className="font-mono text-[10.5px] text-ink-soft">output00.txt</code> files can be dropped in.
      </p>

      {parsed.error ? (
        <p className="mt-2 text-[11px] font-medium text-grade-fail">{parsed.error}</p>
      ) : count > 0 ? (
        <div className="mt-2">
          <p className="text-[11px] text-ink-soft">
            <span className="font-semibold text-ink tabular-nums">{count}</span>{' '}
            {count === 1 ? 'case' : 'cases'} from {parsed.format ? from[parsed.format] : 'paste'}
            {parsed.missingExpected > 0 && (
              <span className="text-grade-fail">
                {' '}· {parsed.missingExpected} without expected output
              </span>
            )}
          </p>
          <ul className="mt-1 space-y-0.5">
            {parsed.cases.slice(0, 3).map((entry, index) => (
              <li key={index} className="flex min-w-0 items-baseline gap-2 font-mono text-[10.5px] text-muted">
                <span className="shrink-0 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                <span className="min-w-0 truncate text-ink-soft">{firstLine(entry.input) || '(no input)'}</span>
                <span className="shrink-0" aria-hidden>→</span>
                <span className="min-w-0 truncate text-ink-soft">{firstLine(entry.expected) || '(none)'}</span>
                {entry.hidden && <span className="shrink-0 font-sans">hidden</span>}
              </li>
            ))}
            {count > 3 && <li className="text-[10.5px] text-muted">and {count - 3} more</li>}
          </ul>
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(event) => setHidden(event.target.checked)}
            className="room-focus h-3.5 w-3.5 accent-ink"
          />
          All hidden
        </label>
        {existing.length > 0 && (
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted">
            <input
              type="checkbox"
              checked={replace}
              onChange={(event) => setReplace(event.target.checked)}
              className="room-focus h-3.5 w-3.5 accent-ink"
            />
            Replace the {existing.length} current
          </label>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          <input
            ref={picker}
            type="file"
            multiple
            accept=".txt,.in,.out,.json,.ans,text/plain,application/json"
            className="hidden"
            onChange={(event) => {
              void readFiles(event.target.files)
              event.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => picker.current?.click()}
            className="press room-focus flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-(--room-hover)"
          >
            <FileIcon />
            Files
          </button>
          <button
            type="button"
            onClick={onClose}
            className="press room-focus rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-(--room-hover) hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={commit}
            disabled={!count || Boolean(parsed.error)}
            className="press room-focus rounded-lg bg-royal px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[color-mix(in_srgb,var(--color-royal)_86%,#000)] disabled:opacity-40"
          >
            {replace ? 'Replace with' : 'Add'} {count || ''} {count === 1 ? 'case' : 'cases'}
          </button>
        </span>
      </div>
    </div>
  )
}

function firstLine(text: string): string {
  const [line, ...rest] = text.split('\n')
  return rest.length ? `${line} …` : line
}

const MARKDOWN_SYNTAX: [string, string][] = [
  ['## Input', 'heading'],
  ['**bold**  *italic*', 'emphasis'],
  ['`x = 1`', 'inline code'],
  ['```python', 'code block, closed by ```'],
  ['- item  /  1. item', 'lists'],
  ['| a | b |', 'table, then | - | - |'],
  ['[text](https://…)', 'link'],
  ['> note', 'quote'],
]

/** The marks the statement understands, right where they are typed. */
function MarkdownSheet({ onPreview }: { onPreview: () => void }) {
  return (
    <div className="mb-1.5 rounded-lg bg-surface-alt px-2.5 py-2">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11px] leading-5">
        {MARKDOWN_SYNTAX.map(([mark, means]) => (
          <div key={mark} className="contents">
            <dt className="font-mono text-[10.5px] whitespace-pre text-ink">{mark}</dt>
            <dd className="text-muted">{means}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1.5 text-[11px] leading-5 text-muted">
        A new line stays a new line. Titles pasted from a judge, like Input Format or
        Constraints, turn into headings.{' '}
        <button
          type="button"
          onClick={onPreview}
          className="press room-focus rounded font-medium text-ink-soft underline decoration-line-strong underline-offset-2 hover:text-ink"
        >
          Preview
        </button>{' '}
        shows what the candidate reads.
      </p>
    </div>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[12px] font-semibold text-ink">{label}</span>
        {hint && <span className="text-[11px] text-muted">{hint}</span>}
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
      <span className="animate-fade-up flex items-center gap-1 text-[11px] font-medium text-ink-soft">
        <TickIcon />
        Saved
      </span>
    )
  }
  if (save.state === 'bad') {
    return <span className="text-[11px] font-semibold text-grade-fail">Not saved</span>
  }
  return <span className="text-[11px] text-muted">Autosave</span>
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

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1.6 8s2.4-4.4 6.4-4.4S14.4 8 14.4 8s-2.4 4.4-6.4 4.4S1.6 8 1.6 8z" />
      <circle cx="8" cy="8" r="1.9" />
    </svg>
  )
}

/** The Markdown mark: an M beside a down arrow. */
function MarkdownIcon() {
  return (
    <svg viewBox="0 0 20 14" className="h-3 w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="0.65" y="0.65" width="18.7" height="12.7" rx="2.2" />
      <path d="M3.6 10V4l2.4 3 2.4-3v6" />
      <path d="M13.8 4v5.6M11.6 7.6l2.2 2.4 2.2-2.4" />
    </svg>
  )
}

function ImportIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 2.6v7.2M5 6.9 8 9.8l3-2.9" />
      <path d="M3 10.6v2h10v-2" />
    </svg>
  )
}

function FileIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 1.8h5l3 3v9.4H4z" />
      <path d="M9 1.8v3h3" />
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
