import { useEffect, useRef, useState } from 'react'
import { loadAgentChat, runAgent, saveAgentChat, settle, toolArgs } from '../../lib/ai/agent'
import type { AgentHost, ProposedWrite } from '../../lib/ai/agent'
import { ASSIST_LIMITS } from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage, ToolCall } from '../../lib/ai/assistant'
import { lineDiff } from './diff'
import { Answer } from './AssistantPanel'

/** The page's side of the agent: its files and its runtime. Writes land only after Accept. */
export interface AgentWorkspace {
  paths(): string[]
  read(path: string): string | undefined
  write(path: string, content: string): void
  run(command: string): Promise<{ output: string; code: number }>
}

const STARTERS = [
  'Read the README and run the tests. What fails, and why?',
  'Fix the first failing test with the smallest change you can.',
  'Explain how the code for Stage 1 fits together before we change it.',
]

function DiffLines({ before, after }: { before: string; after: string }) {
  const lines = lineDiff(before, after)
  return (
    <pre className="max-h-72 overflow-auto bg-surface-alt/60 px-2.5 py-2 font-mono text-[11.5px] leading-[1.5]">
      {lines.map((line, index) => (
        <div key={index} className={line.startsWith('+ ') ? 'text-easy' : line.startsWith('- ') ? 'text-hard' : line === '@@' ? 'text-muted' : 'text-ink-soft'}>
          {line || ' '}
        </div>
      ))}
    </pre>
  )
}

function Step({ call, result }: { call: ToolCall; result: string | undefined }) {
  const { path, command, reason, content } = toolArgs(call)
  const running = result === undefined
  let label: string
  let tone = 'text-muted'
  let detail: string | null = result ?? null
  if (call.function.name === 'list_files') {
    label = 'Listed the files'
    detail = null
  } else if (call.function.name === 'read_file') {
    label = `Read ${path ?? '?'}`
    detail = null
  } else if (call.function.name === 'run_command') {
    const code = /^exit code (\d+)/.exec(result ?? '')?.[1]
    label = `Ran ${command ?? '?'}`
    if (code !== undefined) tone = code === '0' ? 'text-easy' : 'text-hard'
  } else {
    const accepted = result !== undefined && /accepted/.test(result)
    label = `${running ? 'Wants to write' : accepted ? 'Wrote' : 'Rejected write to'} ${path ?? '?'}`
    if (!running) tone = accepted ? 'text-easy' : 'text-hard'
    detail = content ?? null
  }
  return (
    <details className="group rounded-lg border border-line text-[12px]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-1.5">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${running ? 'animate-pulse bg-brand' : tone === 'text-hard' ? 'bg-hard' : tone === 'text-easy' ? 'bg-easy' : 'bg-line'}`} />
        <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink-soft">{label}</span>
        {reason && <span className="hidden truncate text-[11px] text-muted sm:inline">{reason}</span>}
        {detail && <span className="text-[10.5px] text-muted group-open:rotate-90">&gt;</span>}
      </summary>
      {detail && (
        <pre className="max-h-64 overflow-auto border-t border-line bg-surface-alt/60 px-2.5 py-2 font-mono text-[11px] leading-[1.5] whitespace-pre-wrap text-ink-soft">
          {detail}
        </pre>
      )}
    </details>
  )
}

/**
 * The agent mode of the assistant: it reads files, runs the tests and
 * proposes whole-file writes that wait for the solver's Accept. Every step
 * shows in the log, so the solver can explain what happened afterwards.
 */
export function AgentChat({
  slug,
  title,
  workspace,
  settings,
  blocked,
  onModel,
  clearSignal,
}: {
  slug: string
  title: string
  workspace: AgentWorkspace
  settings: AiSettings
  /** Why nothing can be sent with these settings, or null. */
  blocked: string | null
  onModel: (model: string) => void
  /** Bumped by the panel's Clear button. */
  clearSignal: number
}) {
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadAgentChat(slug))
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ change: ProposedWrite; resolve: (accepted: boolean) => void } | null>(null)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const pendingRef = useRef(pending)
  pendingRef.current = pending

  useEffect(() => saveAgentChat(slug, messages), [messages, slug])
  useEffect(
    () => () => {
      abort.current?.abort()
      pendingRef.current?.resolve(false)
    },
    [],
  )
  const seenClear = useRef(clearSignal)
  useEffect(() => {
    if (clearSignal === seenClear.current) return
    seenClear.current = clearSignal
    abort.current?.abort()
    setMessages([])
    setError('')
  }, [clearSignal])
  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, pending, busy])

  const decide = (accepted: boolean) => {
    if (!pending) return
    if (accepted) workspace.write(pending.change.path, pending.change.after)
    pending.resolve(accepted)
    setPending(null)
  }

  const send = async (text: string) => {
    const content = text.trim().slice(0, ASSIST_LIMITS.messageChars)
    if (!content || busy || blocked) return
    const history = [...settle(messages), { role: 'user' as const, content }]
    setMessages(history)
    setInput('')
    setError('')
    setBusy(true)
    const controller = new AbortController()
    abort.current = controller
    let latest = history
    const host: AgentHost = {
      paths: () => workspace.paths(),
      read: (path) => workspace.read(path),
      run: (command) => workspace.run(command),
      propose: (change) =>
        new Promise<boolean>((resolve) => {
          if (controller.signal.aborted) return resolve(false)
          setPending({ change, resolve })
        }),
    }
    try {
      const done = await runAgent({
        problem: title,
        readme: workspace.read('README.md'),
        history,
        settings,
        host,
        signal: controller.signal,
        onUpdate: (next) => {
          latest = next
          setMessages(next)
        },
      })
      if (done.model) onModel(done.model)
    } catch (caught) {
      if (controller.signal.aborted) setMessages([...settle(latest), { role: 'assistant', content: '*(stopped)*' }])
      else {
        setMessages(settle(latest))
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      pendingRef.current?.resolve(false)
      setPending(null)
      setBusy(false)
      abort.current = null
    }
  }

  const stop = () => {
    abort.current?.abort()
    pendingRef.current?.resolve(false)
    setPending(null)
  }

  const results = new Map(messages.filter((m) => m.role === 'tool').map((m) => [m.tool_call_id, m.content]))

  return (
    <>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 && !busy ? (
          <div className="flex flex-col gap-3">
            <p className="text-[12.5px] leading-[1.55] text-muted">
              The agent reads your files, runs the tests and proposes edits. Nothing lands in your files until you press Accept, and every step it takes stays in the log. You still own the code: be ready to explain each change.
            </p>
            <div className="flex flex-col gap-1.5">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setInput(starter)}
                  className="press rounded-lg border border-line px-3 py-2 text-left text-[12.5px] text-ink-soft hover:border-brand-ring hover:bg-brand-soft/40 hover:text-ink"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((message, index) => {
              if (message.role === 'tool') return null
              if (message.role === 'user') {
                return (
                  <div key={index} className="mt-1 ml-6 self-end rounded-xl rounded-br-sm bg-brand-soft px-3 py-2 text-[13px] leading-[1.5] whitespace-pre-wrap text-ink">
                    {message.content}
                  </div>
                )
              }
              return (
                <div key={index} className="flex flex-col gap-1.5">
                  {message.content && <Answer text={message.content} />}
                  {message.tool_calls?.map((call) => <Step key={call.id} call={call} result={results.get(call.id)} />)}
                </div>
              )
            })}
            {pending && (
              <div className="animate-slide-in overflow-hidden rounded-lg border border-brand-ring">
                <div className="flex items-center gap-2 border-b border-line bg-brand-soft/50 px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] font-semibold text-ink">
                    {pending.change.path}
                    {pending.change.before === null && <span className="ml-1.5 font-sans text-[10.5px] font-normal text-muted">new file</span>}
                  </span>
                </div>
                {pending.change.reason && <p className="border-b border-line px-2.5 py-1.5 text-[12px] text-ink-soft">{pending.change.reason}</p>}
                <DiffLines before={pending.change.before ?? ''} after={pending.change.after} />
                <div className="flex justify-end gap-1.5 border-t border-line px-2.5 py-1.5">
                  <button type="button" onClick={() => decide(false)} className="press rounded-md px-2.5 py-1 text-[12px] font-semibold text-muted hover:text-hard">
                    Reject
                  </button>
                  <button type="button" onClick={() => decide(true)} className="btn-amber press h-7 px-3 text-[12px]">
                    Accept
                  </button>
                </div>
              </div>
            )}
            {busy && !pending && (
              <div className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                Working
              </div>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-hard/30 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">
            {error}
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-line p-2.5">
        {blocked ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-[12.5px] text-muted">{blocked}</p>
        ) : (
          <div className="flex items-end gap-1.5">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void send(input)
                }
              }}
              rows={2}
              placeholder={busy ? 'The agent is working...' : 'Give the agent a task (Enter to send)'}
              className="min-h-[2.5rem] flex-1 resize-none rounded-lg border border-line bg-surface-alt/60 px-2.5 py-2 text-[13px] leading-[1.45] text-ink outline-none placeholder:text-muted focus:border-brand"
            />
            {busy ? (
              <button type="button" onClick={stop} className="btn-outline press h-9 px-3 text-[12px]">
                Stop
              </button>
            ) : (
              <button type="button" onClick={() => void send(input)} disabled={!input.trim()} className="btn-amber press h-9 px-3 text-[12px]">
                Send
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}
