import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { retryRequest, type ImportRequest, type ImportedProblem } from '../../../supabase/functions/_shared/leetcode'
import { computeCases, streamImport, type CaseProgress, type PreparedCase } from '../../lib/room/leetcode'
import { renderStatement } from '../room/markdown'
import { advance, initialPipeline } from './pipeline'
import { PipelineStrip } from './PipelineStrip'
import { useTypewriter } from './useTypewriter'
import { ScrapeIcon } from './icons'
import './leetcode.css'

export interface ReadyImport {
  problem: ImportedProblem
  cases: PreparedCase[]
  verified: boolean
}

const TONE_TEXT = { Easy: 'text-easy', Medium: 'text-medium', Hard: 'text-hard' } as const

const ROW_LABEL: Record<CaseProgress['status'], string> = { kept: '', dropped: 'dropped', mismatch: 'mismatch' }

export function LeetCodeImport({
  request,
  onClose,
  onUse,
}: {
  request: ImportRequest
  onClose: () => void
  onUse: (ready: ReadyImport) => void
}) {
  const [query, setQuery] = useState('query' in request ? request.query : '')
  const [pipeline, dispatch] = useReducer(advance, undefined, initialPipeline)
  const [problem, setProblem] = useState<ImportedProblem | null>(null)
  const [rows, setRows] = useState<CaseProgress[]>([])
  const [ready, setReady] = useState<ReadyImport | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lastRequest, setLastRequest] = useState<ImportRequest | null>(null)
  const abort = useRef<AbortController | null>(null)
  const typed = useTypewriter(problem?.statement ?? '', problem !== null)

  const start = useCallback(async (next: ImportRequest) => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    const live = () => !controller.signal.aborted
    setLastRequest(next)
    dispatch({ step: 'reset' })
    setProblem(null)
    setRows([])
    setReady(null)
    setError('')
    setBusy(true)
    try {
      const got = await streamImport(
        next,
        (event) => {
          if (live()) dispatch(event)
        },
        controller.signal,
      )
      if (!live()) return
      setProblem(got)
      dispatch({ step: 'pyodide', status: 'start', detail: 'loading' })
      const set = await computeCases(
        got,
        (row) => {
          if (live()) setRows((current) => [...current, row])
        },
        (message) => {
          if (live()) dispatch({ step: 'pyodide', status: 'start', detail: message })
        },
        controller.signal,
      )
      if (!live()) return
      dispatch({ step: 'pyodide', status: 'done', detail: `${set.cases.length} cases` })
      dispatch({ step: 'ready' })
      setReady({ problem: got, cases: set.cases, verified: set.verified })
    } catch (failure) {
      if (!live()) return
      const message = (failure as Error).message
      setError(message)
      dispatch({ step: 'fail', message })
    } finally {
      if (live()) setBusy(false)
    }
  }, [])

  useEffect(() => {
    if ('random' in request || request.query.trim()) void start(request)
    return () => abort.current?.abort()
  }, [request, start])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const total = problem ? problem.examples.length + problem.generated.length : 0
  const kept = rows.filter((row) => row.status !== 'dropped').length
  // Once a problem has landed, fresh tests are what help; before that, just try again.
  const regenerate = problem !== null

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-[rgb(4_10_8/0.42)] px-4 py-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lc-title"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative flex max-h-[calc(100dvh-32px)] w-full max-w-3xl flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
            <ScrapeIcon />
          </span>
          <h2 id="lc-title" className="text-[16px] font-bold text-ink">Import from LeetCode</h2>
          <button type="button" onClick={onClose} className="btn-ghost press ml-auto h-8 w-8 text-[18px]" aria-label="Close">
            {'×'}
          </button>
        </header>

        <form
          className="flex gap-2 px-5 pt-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (query.trim()) void start({ query })
          }}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="1072 or a problem link"
            className="input h-11 flex-1 font-mono text-[14px]"
            autoFocus
            spellCheck={false}
            aria-label="LeetCode problem"
          />
          <button type="submit" disabled={busy || !query.trim()} className="btn-brand press h-11 px-4 text-[14px]">
            {busy ? 'Scraping' : 'Scrape'}
          </button>
        </form>

        <PipelineStrip state={pipeline} />

        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-5 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-xl border border-line bg-surface-alt/40 p-4" aria-label="Statement">
            {problem ? (
              <>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[15px] font-bold text-ink">
                    {problem.frontendId}. {problem.title}
                  </h3>
                  <span className={`text-[12px] font-semibold ${TONE_TEXT[problem.difficulty]}`}>{problem.difficulty}</span>
                </div>
                <div className="mt-3 max-h-[340px] overflow-y-auto" onClick={typed.skip}>
                  <div className="prose-problem" dangerouslySetInnerHTML={{ __html: renderStatement(typed.shown) }} />
                  {!typed.done && <span className="lc-caret" aria-hidden="true" />}
                </div>
              </>
            ) : (
              <div className="space-y-2.5 pt-1" aria-hidden="true">
                {[92, 78, 85, 60].map((width, index) => (
                  <span
                    key={index}
                    className={`block h-3 rounded bg-line/70 ${busy ? 'animate-pulse' : ''}`}
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="min-w-0" aria-label="Cases">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[12px] font-semibold text-ink">Cases</h3>
              {total > 0 && (
                <span className="font-mono text-[11px] text-muted">
                  {kept}/{total}
                </span>
              )}
            </div>
            <ul className="mt-2 space-y-1.5">
              {rows.map((row) => (
                <li
                  key={row.name}
                  className="lc-row-in flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px]"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      row.status === 'kept' ? 'bg-brand' : row.status === 'mismatch' ? 'bg-medium' : 'bg-hard'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-ink">{row.name}</span>
                  <span className="ml-auto text-[11px] text-muted">
                    {ROW_LABEL[row.status] || (row.hidden ? 'hidden' : 'shown')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3.5">
          {error ? (
            <p role="alert" className="min-w-0 flex-1 text-[13px] text-hard">
              {error}
            </p>
          ) : ready && !ready.verified ? (
            <p className="min-w-0 flex-1 text-[13px] text-medium">Unverified</p>
          ) : (
            <span className="flex-1" />
          )}
          {lastRequest && (error || (ready && !ready.verified)) && (
            <button
              type="button"
              onClick={() => void start(retryRequest(lastRequest, problem, regenerate))}
              disabled={busy}
              className="btn-outline press h-10 px-3.5 text-[13px]"
            >
              {regenerate ? 'Regenerate' : 'Retry'}
            </button>
          )}
          <button
            type="button"
            onClick={() => ready && onUse(ready)}
            disabled={!ready}
            className="btn-brand press h-10 px-4 text-[14px]"
          >
            Use problem
          </button>
        </footer>
      </div>
    </div>
  )
}
