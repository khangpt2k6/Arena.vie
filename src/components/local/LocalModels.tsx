import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { APPS, appAt, fixFor, learn, lookAround } from '../../lib/ai/local/servers'
import type { App, Seen } from '../../lib/ai/local/servers'
import { useLocalStatus } from '../../lib/ai/local/status'
import { download, stopDownload } from '../../lib/ai/local/tab'
import { TAB_MODELS, asLocal, forget, graphics, whereIs } from '../../lib/ai/local/tabModels'
import type { Card, TabModel } from '../../lib/ai/local/tabModels'
import { LocalError, gigabytes } from '../../lib/ai/local/types'
import type { LocalModel } from '../../lib/ai/local/types'
import { CopyLine } from '../CopyLine'

const isSame = (a: LocalModel | undefined, b: LocalModel) => a?.engine === b.engine && a.id === b.id && a.baseUrl === b.baseUrl

/** A model to pick: what it is on the left, what to do about it on the right. */
function Row({ name, about, title, on, onPick, children }: { name: string; about: ReactNode; title?: string; on: boolean; onPick?: () => void; children?: ReactNode }) {
  const dot = (
    <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${on ? 'border-brand bg-brand' : 'border-line-strong bg-surface'}`} aria-hidden>
      {on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
    </span>
  )
  return (
    <li className={`flex items-start gap-2.5 px-2.5 py-2 transition-colors ${on ? 'bg-brand-soft' : ''}`}>
      <button type="button" role="radio" aria-checked={on} disabled={!onPick} onClick={onPick} title={title} className="flex min-w-0 flex-1 items-start gap-2.5 text-left disabled:cursor-default">
        {dot}
        <span className="min-w-0">
          <span className="block truncate text-[12.5px] font-bold text-ink">{name}</span>
          <span className="block text-[11.5px] leading-snug text-muted">{about}</span>
        </span>
      </button>
      {children}
    </li>
  )
}

const SMALL = 'press shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-semibold'

function Progress({ part, label }: { part: number; label: string }) {
  return (
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-alt" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${Math.max(2, part * 100)}%` }} />
    </div>
  )
}

/** The models that run in this tab, on the graphics card. */
function InThisTab({ value, onPick }: { value: LocalModel | undefined; onPick: (model: LocalModel) => void }) {
  const [card, setCard] = useState<Card | null>(null)
  const [places, setPlaces] = useState<Record<string, 'here' | 'part' | 'away'>>({})
  const [error, setError] = useState('')
  const status = useLocalStatus()
  const { getting } = status

  useEffect(() => {
    let gone = false
    void graphics().then((found) => !gone && setCard(found))
    void Promise.all(TAB_MODELS.map(async (model) => [model.id, await whereIs(model)] as const)).then((found) => !gone && setPlaces(Object.fromEntries(found)))
    return () => {
      gone = true
    }
    // Looked at again when a download ends, however it ended.
  }, [getting])

  const get = async (model: TabModel) => {
    setError('')
    onPick(asLocal(model))
    try {
      await download(model.id)
    } catch (caught) {
      if (!(caught instanceof DOMException)) setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  const remove = async (model: TabModel) => {
    await forget(model)
    setPlaces((current) => ({ ...current, [model.id]: 'away' }))
  }

  if (card?.why) return <p className="rounded-lg border border-line bg-surface px-2.5 py-2 text-[12px] text-muted">{card.why}</p>
  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {TAB_MODELS.map((model) => {
          const local = asLocal(model)
          const place = places[model.id]
          const coming = getting === model.id
          const far = status.phase === 'fetch' ? (status.part ?? 0) : status.phase === 'load' ? 1 : 0
          return (
            <Row
              key={model.id}
              name={model.name}
              on={isSame(value, local)}
              onPick={place === 'here' || coming ? () => onPick(local) : undefined}
              about={
                coming ? (
                  <>
                    {status.phase === 'load' ? 'Getting it ready...' : `${gigabytes(model.size * far)} of ${gigabytes(model.size)}`}
                    <Progress part={far} label={`Downloading ${model.name}`} />
                  </>
                ) : (
                  `${model.about} Takes about ${gigabytes(model.memory)} of graphics memory.`
                )
              }
            >
              {coming ? (
                <button type="button" onClick={stopDownload} className={`${SMALL} text-muted hover:bg-surface-alt hover:text-ink`}>
                  Stop
                </button>
              ) : place === 'here' ? (
                <button type="button" onClick={() => void remove(model)} title={`Frees ${gigabytes(model.size)}`} aria-label={`Delete ${model.name}`} className={`${SMALL} text-muted hover:bg-hard/10 hover:text-hard`}>
                  Delete
                </button>
              ) : (
                <button type="button" onClick={() => void get(model)} disabled={!card || getting !== null} className={`${SMALL} bg-brand-soft text-brand-dark ring-1 ring-brand-ring ring-inset hover:bg-surface disabled:opacity-50`}>
                  {place === 'part' ? 'Resume' : 'Get'} {gigabytes(model.size)}
                </button>
              )}
            </Row>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="text-[12px] text-hard">
          {error}
        </p>
      )}
    </>
  )
}

/** What one program had to say, with the way out when it says no. */
function Found({ seen, value, onPick }: { seen: Seen; value: LocalModel | undefined; onPick: (model: LocalModel) => void }) {
  if (seen.state === 'ready') {
    return (
      <ul className="max-h-52 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface" aria-label={`Models in ${seen.app.name}`}>
        {seen.models.map((model) => (
          <Row key={model.id} name={model.name} title={model.id} on={isSame(value, model)} onPick={() => onPick(model)} about={[seen.app.name, model.size && gigabytes(model.size), model.holds && 'loaded'].filter(Boolean).join(', ')} />
        ))}
      </ul>
    )
  }
  if (seen.state === 'refused') {
    return (
      <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-2.5 text-[12px] text-ink-soft">
        <p>
          <strong className="text-ink">{seen.app.name}</strong> is running, but it turns websites away until you allow this one.
        </p>
        {fixFor(seen.app, location.origin).map((fix) => (
          <div key={fix.where} className="flex flex-col gap-1.5">
            <p>{fix.where}</p>
            {fix.line && <CopyLine text={fix.line} label="the command" />}
          </div>
        ))}
      </div>
    )
  }
  return (
    <p className="text-[12px] text-muted">
      <strong className="text-ink-soft">{seen.app.name}</strong> {seen.state === 'empty' ? 'is running and has no chat model yet.' : 'did not answer.'}
    </p>
  )
}

const BLOCKED = 'The browser keeps this site away from programs on your computer. Click the icon left of the address, allow access to apps on this device, and look again.'

/** Models in programs that listen on this computer. Looked for on a click, because the browser asks first. */
function InPrograms({ value, onPick }: { value: LocalModel | undefined; onPick: (model: LocalModel) => void }) {
  const [seen, setSeen] = useState<Seen[] | null>(null)
  const [looking, setLooking] = useState(false)
  const [error, setError] = useState('')
  const [typed, setTyped] = useState('')
  const picked = value && value.engine !== 'tab' ? value : null

  const look = async (apps: App[]) => {
    setLooking(true)
    setError('')
    try {
      const found = await lookAround(apps)
      setSeen(found)
    } catch (caught) {
      setSeen(null)
      setError(caught instanceof LocalError && caught.kind === 'blocked' ? BLOCKED : caught instanceof Error ? caught.message : String(caught))
    } finally {
      setLooking(false)
    }
  }

  const pick = async (model: LocalModel) => {
    onPick(model)
    onPick(await learn(model))
  }

  const own = appAt(typed)
  // What is there comes first. Everybody silent is one sentence and not three.
  const answered = seen?.filter((entry) => entry.state !== 'silent') ?? []
  const silent = seen?.filter((entry) => entry.state === 'silent').map((entry) => entry.app.name) ?? []

  return (
    <div className="flex flex-col gap-2">
      {!seen && picked && (
        <ul className="rounded-xl border border-line bg-surface">
          <Row name={picked.name} title={picked.id} on about={picked.app} />
        </ul>
      )}
      {answered.map((entry) => (
        <Found key={entry.app.key} seen={entry} value={value} onPick={(model) => void pick(model)} />
      ))}
      {silent.length > 0 && <p className="text-[12px] text-muted">No answer from {silent.length > 1 ? `${silent.slice(0, -1).join(', ')} or ${silent.at(-1)}` : silent[0]}.</p>}
      {error && (
        <p role="alert" className="text-[12px] leading-snug text-hard">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => void look(APPS)} disabled={looking} className="btn-outline press h-7 px-3 text-[11.5px]">
          {looking ? 'Looking...' : seen || error ? 'Look again' : 'Find Ollama, LM Studio, llama.cpp'}
        </button>
        {(seen || error) && (
          <form
            className="flex min-w-0 flex-1 items-center gap-1.5"
            onSubmit={(event) => {
              event.preventDefault()
              if (own) void look([own])
            }}
          >
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="or a port, like 8000"
              aria-label="Another address on this computer"
              spellCheck={false}
              className="h-7 min-w-0 flex-1 rounded-full border border-line bg-surface px-3 font-mono text-[11.5px] text-ink outline-none focus:border-brand-ring"
            />
            {own && (
              <button type="submit" disabled={looking} className={`${SMALL} bg-brand-soft text-brand-dark ring-1 ring-brand-ring ring-inset`}>
                Look
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}

const HEAD = 'text-[11px] font-semibold uppercase tracking-[0.05em] text-muted'

/** Picks the model on this computer that answers in the chat, the agent and the scorecard. */
export default function LocalModels({ value, onPick }: { value: LocalModel | undefined; onPick: (model: LocalModel) => void }) {
  return (
    <div className="flex flex-col gap-3" role="radiogroup" aria-label="Which model">
      <div className="flex flex-col gap-1.5">
        <span className={HEAD}>In this tab</span>
        <InThisTab value={value} onPick={onPick} />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={HEAD}>In a program you have</span>
        <InPrograms value={value} onPick={onPick} />
      </div>
      <p className="text-[11.5px] leading-snug text-muted">No key and no account, and what you ask it stays on this computer. A small model gets more wrong than a big one, so read what it hands you.</p>
    </div>
  )
}
