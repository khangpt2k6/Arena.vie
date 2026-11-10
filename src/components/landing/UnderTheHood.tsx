import type { CSSProperties, ReactNode } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { Check } from './icons'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'

/*
 * How the AI features are built, drawn rather than told. Every label is
 * checkable in the repository:
 * - the agent loop, its 16 step cap and the command allowlist: src/lib/ai/agent.ts
 * - model routes, reasoning effort, the JSON scorecard and its shape:
 *   supabase/functions/_shared/assistant.ts
 * - auth, the plan check, fallbacks and the 30 s first byte timeout:
 *   supabase/functions/ai-assist/index.ts
 * - live evals: scripts/check_ai.ts (`npm run check-ai`)
 */

function Tile({ title, className = '', index, children }: { title: string; className?: string; index: number; children: ReactNode }) {
  return (
    <div ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className={`l-card l-hood-tile ${className}`}>
      <h3 className="l-hood-title">{title}</h3>
      {children}
    </div>
  )
}

/* ---------- request path ---------- */

const PATH = [
  { name: 'Browser', tag: 'React', chips: ['Monaco', 'Pyodide pytest', 'Agent loop', 'Diff gate'] },
  { name: 'ai-assist', tag: 'Edge function', chips: ['Auth + VIP', 'Validate', 'Prompt per kind', 'Model router'] },
  { name: 'Models', tag: 'OpenAI-compatible', chips: ['gpt-5.4-mini', 'gpt-5-mini', 'Your own key'] },
]

function Wire({ out, back }: { out: string; back: string }) {
  return (
    <div className="l-wire" aria-hidden="true">
      <span className="l-wire-rail" data-dir="out">
        <span className="l-wire-label">{out}</span>
      </span>
      <span className="l-wire-rail" data-dir="back">
        <span className="l-wire-label">{back}</span>
      </span>
    </div>
  )
}

function RequestPath() {
  return (
    <div className="l-path">
      {PATH.map((node, index) => (
        <div key={node.name} className="contents">
          {index > 0 && <Wire out={index === 1 ? 'request' : 'completion'} back={index === 1 ? 'SSE stream' : 'tokens'} />}
          <div className="l-path-node">
            <span className="l-path-tag">{node.tag}</span>
            <span className="l-path-name">{node.name}</span>
            <span className="mt-3 flex flex-wrap gap-1.5">
              {node.chips.map((chip) => (
                <span key={chip} className="l-path-chip">
                  {chip}
                </span>
              ))}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- agent loop ---------- */

const CX = 180
const CY = 160
const R = 112
const LOOP = [
  { x: CX, y: CY - R, label: 'Model decides', sub: 'next tool' },
  { x: CX + R, y: CY, label: 'Tool call', sub: 'one at a time' },
  { x: CX, y: CY + R, label: 'You accept', sub: 'writes only' },
  { x: CX - R, y: CY, label: 'Workspace', sub: 'pytest runs' },
]

/** An arrowhead on the ring, pointing clockwise, at `deg` from the top. */
function RingArrow({ deg }: { deg: number }) {
  const rad = ((deg - 90) * Math.PI) / 180
  const x = CX + R * Math.cos(rad)
  const y = CY + R * Math.sin(rad)
  return <path d="M-5,-6 L5,0 L-5,6 Z" className="l-loop-arrow" transform={`translate(${x} ${y}) rotate(${deg})`} />
}

function AgentLoop() {
  const reduced = useReducedMotion()
  const ring = `M${CX},${CY - R} A${R},${R} 0 1,1 ${CX - 0.01},${CY - R}`
  return (
    <svg viewBox="0 0 360 320" className="l-loop" role="img" aria-label="The agent loop: the model decides, calls one tool, writes wait for your accept, the workspace runs it, and the result goes back to the model, at most 16 steps">
      <path d={ring} className="l-loop-ring" />
      {[45, 135, 225, 315].map((deg) => (
        <RingArrow key={deg} deg={deg} />
      ))}
      {!reduced && (
        <circle r="5" className="l-loop-dot">
          <animateMotion dur="5.5s" repeatCount="indefinite" path={ring} />
        </circle>
      )}
      <text x={CX} y={CY + 4} textAnchor="middle" className="l-loop-big">
        ≤16
      </text>
      <text x={CX} y={CY + 26} textAnchor="middle" className="l-loop-small">
        steps
      </text>
      {LOOP.map((node) => (
        <g key={node.label} transform={`translate(${node.x} ${node.y})`}>
          <rect x={-56} y={-21} width={112} height={42} rx={11} className="l-loop-node" />
          <text y={-2} textAnchor="middle" className="l-loop-label">
            {node.label}
          </text>
          <text y={13} textAnchor="middle" className="l-loop-sub">
            {node.sub}
          </text>
        </g>
      ))}
    </svg>
  )
}

/* ---------- routing ---------- */

const ROUTES = [
  { kinds: ['chat', 'coach', 'design', 'agent'], first: 'gpt-5.4-mini', then: 'gpt-5-mini', effort: 'low' },
  { kinds: ['grade'], first: 'gpt-5-mini', then: 'gpt-5.4-mini', effort: 'medium' },
]

function Routing() {
  return (
    <div className="grid gap-3">
      {ROUTES.map((route) => (
        <div key={route.first} className="l-route">
          <span className="flex flex-wrap gap-1">
            {route.kinds.map((kind) => (
              <span key={kind} className="l-path-chip">
                {kind}
              </span>
            ))}
          </span>
          <span className="l-route-arrow" aria-hidden="true" />
          <span className="l-route-model">{route.first}</span>
          <span className="l-route-fallback">
            <span aria-hidden="true">↳ </span>
            {route.then}
          </span>
          <span className="l-route-effort">effort {route.effort}</span>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <span className="l-path-chip">30 s first byte timeout</span>
        <span className="l-path-chip">SSE streaming</span>
        <span className="l-path-chip">one tool call at a time</span>
      </div>
    </div>
  )
}

/* ---------- judge ---------- */

const EVIDENCE = ['Hidden tests', 'Your diff', 'Your prompts', 'Agent transcript']
const SCORES: [string, number][] = [
  ['correctness', 4],
  ['verification', 4],
  ['ai_use', 3],
]

const K = ({ children }: { children: ReactNode }) => <span className="l-j-key">"{children}"</span>
const S = ({ children }: { children: ReactNode }) => <span className="l-j-str">"{children}"</span>

function Judge() {
  return (
    <div className="l-judge">
      <ul className="grid gap-1.5">
        {EVIDENCE.map((item) => (
          <li key={item} className="l-path-chip l-judge-in">
            {item}
          </li>
        ))}
      </ul>
      <span className="l-judge-funnel" aria-hidden="true">
        <span>LLM judge</span>
      </span>
      <div className="l-judge-json" role="img" aria-label="An example scorecard: verdict Hire, correctness 4, verification 4, AI use 3">
        <span className="block">{'{'}</span>
        <span className="block pl-[2ch]">
          <K>verdict</K>: <S>Hire</S>,
        </span>
        <span className="block pl-[2ch]">
          <K>dimensions</K>: [
        </span>
        {SCORES.map(([key, score], index) => (
          <span key={key} className="block pl-[4ch]">
            {'{ '}
            <K>key</K>: <S>{key}</S>, <K>score</K>: <span className="l-j-num">{score}</span>
            {index < SCORES.length - 1 ? ' },' : ' }'}
          </span>
        ))}
        <span className="block pl-[2ch]">]</span>
        <span className="block">{'}'}</span>
      </div>
    </div>
  )
}

/* ---------- guardrails and evals ---------- */

const GUARDS = ['Writes wait for Accept', 'Only pytest and python run', 'No raw HTML from models', 'Prompts built on the server']
const EVALS = ['chat stream', 'agent loop on real pytest', 'scorecard JSON']

function Guards() {
  return (
    <div className="grid gap-4">
      <ul className="grid gap-2">
        {GUARDS.map((guard) => (
          <li key={guard} className="flex items-center gap-2.5 text-[14px] font-semibold text-ink">
            <span className="l-guard-icon" aria-hidden="true">
              <Check className="h-3 w-3" />
            </span>
            {guard}
          </li>
        ))}
      </ul>
      <div className="l-evals">
        <span className="l-evals-cmd">$ npm run check-ai</span>
        {EVALS.map((item) => (
          <span key={item} className="l-evals-row">
            <Check className="h-3 w-3" />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Under the hood: the AI system behind the rounds and Owl as a bento of
 * diagrams, for the engineers reading the page. Words are kept to labels.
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
          <p className="mt-5 text-[17px] leading-[1.65] text-ink-soft">One pipeline for the chat, the agent, the grader and Owl.</p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          <Tile title="Request path" index={0} className="lg:col-span-12">
            <RequestPath />
          </Tile>
          <Tile title="Agent loop" index={1} className="lg:col-span-5">
            <AgentLoop />
          </Tile>
          <Tile title="Routing with fallback" index={2} className="lg:col-span-7">
            <Routing />
          </Tile>
          <Tile title="Anchored LLM judge" index={3} className="lg:col-span-7">
            <Judge />
          </Tile>
          <Tile title="Guardrails and live evals" index={4} className="lg:col-span-5">
            <Guards />
          </Tile>
        </div>
      </div>
    </section>
  )
}
