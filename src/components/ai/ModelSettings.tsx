import { Suspense, lazy, useState } from 'react'
import { NOT_SAFE, isSafeEndpoint } from '../../lib/ai/assistant'
import type { AiSettings } from '../../lib/ai/assistant'
import { VIP_OPEN_TO_ALL } from '../../lib/vipInfo'

/** Only for somebody who wants a model on their own computer. */
const LocalModels = lazy(() => import('../local/LocalModels'))

const SOURCES: Record<AiSettings['mode'], string> = { server: 'Arena.vie', local: 'This computer', custom: 'Own key' }

/** Where the answers come from: the site, a model on this computer, or an endpoint with the solver's own key. */
export function ModelSettings({
  initial,
  startOn = initial.mode,
  onSave,
  onCancel,
}: {
  initial: AiSettings
  /** The side to open on, for a button that says "Use my own key". */
  startOn?: AiSettings['mode']
  onSave: (next: AiSettings) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<AiSettings>({ ...initial, mode: startOn })
  const unsafe = draft.mode === 'custom' && draft.baseUrl.trim() !== '' && !isSafeEndpoint(draft.baseUrl)
  const field =
    'w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[12px] text-ink outline-none focus:border-brand-ring focus:shadow-[0_0_0_3px_var(--color-brand-soft)]'
  const label = 'flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted'
  return (
    <div className="animate-slide-in mx-3 mt-2 flex flex-col gap-3 rounded-xl border border-line bg-surface-alt/50 p-3">
      <div className="flex rounded-lg bg-surface-alt p-0.5" role="radiogroup" aria-label="Where the assistant runs">
        {(['server', 'local', 'custom'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={draft.mode === mode}
            onClick={() => setDraft({ ...draft, mode })}
            className={`press flex-1 rounded-md px-1.5 py-1 text-[12px] font-semibold whitespace-nowrap transition-colors ${draft.mode === mode ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {SOURCES[mode]}
          </button>
        ))}
      </div>
      {draft.mode === 'server' ? (
        <p className="text-[12px] text-muted">
          Runs on the site's key and picks the model per task. Needs {VIP_OPEN_TO_ALL ? 'an account' : 'a VIP account'}.
        </p>
      ) : draft.mode === 'local' ? (
        <Suspense fallback={<p className="text-[12px] text-muted">Looking at your graphics card...</p>}>
          <LocalModels value={draft.local} onPick={(local) => setDraft((current) => ({ ...current, local }))} />
        </Suspense>
      ) : (
        <>
          <label className={label}>
            Endpoint
            <input
              className={field}
              value={draft.baseUrl}
              onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
              aria-invalid={unsafe}
              spellCheck={false}
            />
            {unsafe && <span className="text-[11.5px] font-medium normal-case tracking-normal text-hard">{NOT_SAFE}</span>}
          </label>
          <label className={label}>
            API key
            <input
              className={field}
              type="password"
              value={draft.apiKey}
              onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className={label}>
            Model
            <input className={field} value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} placeholder="auto" spellCheck={false} />
          </label>
          <p className="text-[11.5px] text-muted">
            Any OpenAI compatible endpoint. On OpenAI, <code>auto</code> picks the model per task. The key is kept in this browser and sent only to this endpoint.
          </p>
        </>
      )}
      <div className="flex items-center justify-end gap-1.5">
        {initial.apiKey && (
          <button
            type="button"
            onClick={() => onSave({ ...draft, apiKey: '', mode: 'server' })}
            className="press mr-auto rounded-lg px-2 py-1 text-[12px] font-semibold text-hard hover:bg-hard/10"
          >
            Forget my key
          </button>
        )}
        <button type="button" onClick={onCancel} className="press rounded-lg px-3 py-1 text-[12px] font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <button type="button" onClick={() => onSave(draft)} disabled={unsafe || (draft.mode === 'local' && !draft.local)} className="btn-amber press h-7 px-3.5 text-[12px]">
          {draft.mode === 'local' ? 'Use it' : 'Save'}
        </button>
      </div>
    </div>
  )
}
