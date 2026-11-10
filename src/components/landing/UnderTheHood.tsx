import type { CSSProperties } from 'react'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'

/*
 * How the AI features are built, for the engineers reading the page. Every
 * line is checkable in the repository:
 * - the agent loop, its 16 step cap, the command allowlist and the clipping
 *   of old tool output: src/lib/ai/agent.ts
 * - prompts, validation, model routes, reasoning effort, the JSON scorecard
 *   and one tool call at a time: supabase/functions/_shared/assistant.ts
 * - auth, the plan check, fallbacks and timeouts: supabase/functions/ai-assist
 * - sanitized markdown: CoachWidget and the assistant panels
 * - live evals: scripts/check_ai.ts (`npm run check-ai`)
 */

const LAYERS = [
  {
    name: 'Browser',
    tag: 'React, Monaco, Pyodide',
    lines: ['Agent tool loop runs here', 'pytest in a WebAssembly worker', 'Diffs wait for Accept'],
  },
  {
    name: 'ai-assist edge function',
    tag: 'Supabase, Deno',
    lines: ['Auth and plan check', 'Request validation', 'Server-built prompts per kind'],
  },
  {
    name: 'Any OpenAI-compatible model',
    tag: 'OpenAI by default',
    lines: ['Routed per request kind', 'Ordered fallbacks', 'Or your own key, from the browser'],
  },
]

const CARDS = [
  {
    title: 'An agent loop the browser owns',
    body: 'The model only decides. list_files, read_file, write_file and run_command execute against the live workspace, one call at a time, capped at 16 steps, with old tool output clipped head and tail before it is sent again.',
  },
  {
    title: 'Guardrails, not trust',
    body: 'Every write is a diff the candidate accepts or rejects, and a rejection tells the agent to stop and ask. Commands are allowlisted to pytest and python. Model markdown renders without raw HTML, and links only go to this site or http(s).',
  },
  {
    title: 'Prompts live on the server',
    body: 'The edge function builds the system prompt for each kind (chat, agent, grade, coach, design) and validates roles, sizes and tool names, so the key behind it is never a general purpose proxy.',
  },
  {
    title: 'Routing with fallback',
    body: 'Each kind has its own ordered model list, token budget and reasoning effort. A model that is rate limited, down or slow to its first byte falls through to the next. Chat streams as server-sent events; agent steps and scorecards come back whole.',
  },
  {
    title: 'An LLM judge, anchored',
    body: 'The grader returns one JSON scorecard against a written rubric, anchored on the hidden test results, and reads the diff, the prompts and the agent transcript as evidence for each score.',
  },
  {
    title: 'Live evals',
    body: 'npm run check-ai drives the chat stream, the full agent loop against real pytest in a temp directory, and the scorecard, end to end against a live model.',
  },
]

/**
 * Under the hood: the AI system behind the rounds and Owl, drawn as three
 * layers and six decisions. Pitched at engineers, so it names the mechanisms
 * rather than selling them.
 */
export function UnderTheHood() {
  return (
    <section id="stack" aria-labelledby="stack-title" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="max-w-[720px]">
          <p className="l-eyebrow l-kicker">Under the hood</p>
          <h2 id="stack-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Built like a production AI system." />
          </h2>
          <p className="mt-5 text-[17px] leading-[1.65] text-ink-soft">
            The same pipeline serves the chat assistant, the coding agent, the grader and Owl. Here is how a request
            moves through it.
          </p>
        </div>

        <ol ref={reveal} data-reveal aria-label="Request path" className="l-flow mt-12">
          {LAYERS.map((layer, index) => (
            <li key={layer.name} className="l-flow-node l-card" style={{ '--i': index } as CSSProperties}>
              {index > 0 && <span aria-hidden="true" className="l-flow-link" />}
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--l-accent)]">{layer.tag}</span>
              <span className="mt-1.5 block font-display text-[19px] font-bold tracking-[-0.02em] text-ink">{layer.name}</span>
              <ul className="mt-3 grid gap-1.5 text-[13.5px] text-ink-soft">
                {layer.lines.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-[var(--l-accent)]" />
                    {line}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((card, index) => (
            <li
              key={card.title}
              ref={reveal}
              data-reveal
              style={{ '--i': index } as CSSProperties}
              className="l-card l-lift p-6"
            >
              <h3 className="font-display text-[18px] font-bold tracking-[-0.02em] text-ink">{card.title}</h3>
              <p className="mt-2 text-[14.5px] leading-[1.65] text-ink-soft">{card.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
