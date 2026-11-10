import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { createPortal } from 'react-dom'
import { ROUNDS } from './rounds'
import type { WelcomeArtifact } from './welcomeAgent'

/*
 * What the welcome chat "makes": two pictures, a clip and two diagrams, all
 * drawn ahead of time. The chat plays the making of them the way a chat
 * assistant does (a working state, then a reveal) the first time they
 * appear, and shows them finished after that. The pictures are plain SVG with
 * their colours inline, so the download can draw them to a PNG as they are.
 */

type Phase = 'making' | 'reveal' | 'done'

function useSafeId(): string {
  return useId().replace(/[^a-zA-Z0-9_-]/g, '')
}

/** Moves through the phases on a timer when fresh, or starts finished. */
function usePhases(fresh: boolean, makingMs: number, revealMs: number, onReady?: () => void): Phase {
  const [phase, setPhase] = useState<Phase>(fresh ? 'making' : 'done')
  const ready = useRef(onReady)
  ready.current = onReady
  useEffect(() => {
    if (phase === 'done') {
      ready.current?.()
      return
    }
    const timer = window.setTimeout(() => setPhase(phase === 'making' ? (revealMs > 0 ? 'reveal' : 'done') : 'done'), phase === 'making' ? makingMs : revealMs)
    return () => window.clearTimeout(timer)
  }, [phase, makingMs, revealMs])
  return phase
}

function Head({ working, label, children }: { working: boolean; label: string; children?: ReactNode }) {
  return (
    <div className="l-gen-head">
      <span className={working ? 'l-shimmer' : 'text-ink-soft'}>{label}</span>
      <span className="ml-auto flex items-center gap-1">{children}</span>
    </div>
  )
}

/* ---------- pictures ---------- */

const GROWTH: { label: string; color: string; f: (x: number) => number }[] = [
  { label: 'O(1)', color: '#22d3ee', f: () => 0.05 },
  { label: 'O(log n)', color: '#34d399', f: (x) => (Math.log2(1 + 31 * x) / 5) * 0.3 },
  { label: 'O(n)', color: '#a78bfa', f: (x) => 0.55 * x },
  { label: 'O(n log n)', color: '#f0abfc', f: (x) => ((x * Math.log2(1 + 31 * x)) / 5) * 0.85 },
  { label: 'O(n²)', color: '#fbbf24', f: (x) => 1.5 * x * x },
  { label: 'O(2ⁿ)', color: '#f87171', f: (x) => ((2 ** (10 * x) - 1) / 1023) * 8 },
]

const COSTS: [string, string, string][] = [
  ['Hash map get / put', 'O(1) avg', '#22d3ee'],
  ['Binary search', 'O(log n)', '#34d399'],
  ['Heap push / pop', 'O(log n)', '#34d399'],
  ['Two pointers, sliding window', 'O(n)', '#a78bfa'],
  ['Sort', 'O(n log n)', '#f0abfc'],
  ['BFS / DFS on a graph', 'O(V + E)', '#a78bfa'],
  ['All subsets (backtracking)', 'O(2ⁿ)', '#f87171'],
]

const SANS = 'ui-sans-serif, system-ui, Segoe UI, Arial, sans-serif'
const MONO = 'ui-monospace, Consolas, Menlo, monospace'

function curve(f: (x: number) => number): { d: string; end: [number, number] } {
  const [x0, x1, y0, height] = [64, 736, 380, 190]
  let d = ''
  let end: [number, number] = [x0, y0]
  for (let i = 0; i <= 80; i += 1) {
    const x = i / 80
    const v = Math.min(1, f(x))
    const px = x0 + (x1 - x0) * x
    const py = y0 - height * v
    d += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`
    end = [px, py]
    if (v >= 1) break
  }
  return { d, end }
}

function BigOImage({ svgRef }: { svgRef?: Ref<SVGSVGElement> }) {
  const id = useSafeId()
  return (
    <svg ref={svgRef} viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A Big-O cheat sheet: growth curves from O(1) to O(2 to the n), and the cost of common operations">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a1036" />
          <stop offset="1" stopColor="#0a0714" />
        </linearGradient>
        <filter id={`${id}blur`} filterUnits="userSpaceOnUse" x="-200" y="-200" width="1200" height="1200">
          <feGaussianBlur stdDeviation="60" />
        </filter>
      </defs>
      <rect width="800" height="800" fill={`url(#${id}bg)`} />
      <circle cx="690" cy="90" r="170" fill="#7c3aed" opacity="0.35" filter={`url(#${id}blur)`} />
      <circle cx="80" cy="760" r="150" fill="#0891b2" opacity="0.22" filter={`url(#${id}blur)`} />
      <text x="56" y="92" fill="#ffffff" fontFamily={SANS} fontSize="50" fontWeight="800" letterSpacing="-1.5">
        Big-O cheat sheet
      </text>
      <text x="56" y="130" fill="#b7b0cc" fontFamily={SANS} fontSize="20">
        Say the cost out loud for every method you write.
      </text>
      <line x1="64" y1="380" x2="736" y2="380" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="2" />
      <line x1="64" y1="180" x2="64" y2="380" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="2" />
      <text x="736" y="404" textAnchor="end" fill="#8b84a8" fontFamily={MONO} fontSize="15">
        input size n
      </text>
      {GROWTH.map((line) => {
        const { d, end } = curve(line.f)
        return (
          <g key={line.label}>
            <path d={d} fill="none" stroke={line.color} strokeWidth="4" strokeLinecap="round" />
            <text x={Math.min(end[0] + 8, 700)} y={end[1] - 8} fill={line.color} fontFamily={MONO} fontSize="16" fontWeight="700">
              {line.label}
            </text>
          </g>
        )
      })}
      {COSTS.map(([label, cost, color], index) => {
        const y = 440 + index * 46
        return (
          <g key={label}>
            <rect x="40" y={y} width="720" height="40" rx="10" fill="#ffffff" fillOpacity={index % 2 ? 0.02 : 0.05} />
            <text x="60" y={y + 27} fill="#ede9fe" fontFamily={SANS} fontSize="21">
              {label}
            </text>
            <rect x="572" y={y + 5} width="172" height="30" rx="15" fill={color} fillOpacity="0.16" stroke={color} strokeOpacity="0.5" />
            <text x="658" y={y + 26} textAnchor="middle" fill={color} fontFamily={MONO} fontSize="18" fontWeight="700">
              {cost}
            </text>
          </g>
        )
      })}
      <text x="56" y="784" fill="#8b84a8" fontFamily={MONO} fontSize="15">
        arena.vie
      </text>
    </svg>
  )
}

const HABITS: [string, string][] = [
  ['Read the README first', 'Rounding, ordering and errors decide hidden tests.'],
  ['One scoped change per prompt', 'Never paste the whole task in.'],
  ['Share what it depends on', 'Most bad answers never saw the helper next door.'],
  ['Read every diff', 'Reject what you cannot explain. Tests stay yours.'],
  ['Run the tests, then explain', 'Narrating the fix is half the signal.'],
]

function HabitsImage({ svgRef }: { svgRef?: Ref<SVGSVGElement> }) {
  const id = useSafeId()
  return (
    <svg ref={svgRef} viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A poster: five habits for the AI round">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#24124f" />
          <stop offset="1" stopColor="#0a0714" />
        </linearGradient>
        <linearGradient id={`${id}num`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
        <filter id={`${id}blur`} filterUnits="userSpaceOnUse" x="-200" y="-200" width="1200" height="1200">
          <feGaussianBlur stdDeviation="70" />
        </filter>
      </defs>
      <rect width="800" height="800" fill={`url(#${id}bg)`} />
      <circle cx="720" cy="720" r="200" fill="#d946ef" opacity="0.28" filter={`url(#${id}blur)`} />
      <circle cx="120" cy="60" r="160" fill="#22d3ee" opacity="0.18" filter={`url(#${id}blur)`} />
      <text x="56" y="96" fill="#ffffff" fontFamily={SANS} fontSize="46" fontWeight="800" letterSpacing="-1.4">
        5 habits for the AI round
      </text>
      <text x="56" y="136" fill="#c4bde0" fontFamily={SANS} fontSize="20">
        What interviewers score when AI is allowed in the room.
      </text>
      {HABITS.map(([title, sub], index) => {
        const y = 186 + index * 112
        return (
          <g key={title}>
            <rect x="40" y={y} width="720" height="96" rx="20" fill="#ffffff" fillOpacity="0.05" stroke="#ffffff" strokeOpacity="0.08" />
            <circle cx="96" cy={y + 48} r="28" fill={`url(#${id}num)`} />
            <text x="96" y={y + 58} textAnchor="middle" fill="#ffffff" fontFamily={SANS} fontSize="28" fontWeight="800">
              {index + 1}
            </text>
            <text x="148" y={y + 42} fill="#ffffff" fontFamily={SANS} fontSize="26" fontWeight="700">
              {title}
            </text>
            <text x="148" y={y + 72} fill="#c4bde0" fontFamily={SANS} fontSize="18.5">
              {sub}
            </text>
          </g>
        )
      })}
      <text x="56" y="784" fill="#8b84a8" fontFamily={MONO} fontSize="15">
        arena.vie · practice the AI round
      </text>
    </svg>
  )
}

const PICTURES = {
  bigo: { Image: BigOImage, file: 'big-o-cheat-sheet.png' },
  habits: { Image: HabitsImage, file: 'ai-round-habits.png' },
}

/** Draws the SVG to a canvas and saves it as a PNG. */
async function savePng(svg: SVGSVGElement, name: string): Promise<void> {
  const size = 1600
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', String(size))
  clone.setAttribute('height', String(size))
  const source = new XMLSerializer().serializeToString(clone)
  const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('The picture could not be drawn.'))
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    canvas.getContext('2d')?.drawImage(image, 0, 0, size, size)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** The picture full size over the page. Escape closes it without closing the chat behind. */
function Lightbox({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return createPortal(
    <div className="l-lightbox" role="dialog" aria-label="Full size picture" onClick={onClose}>
      <div className="l-lightbox-img">{children}</div>
    </div>,
    document.body,
  )
}

function Picture({ id, fresh, onReady }: { id: 'bigo' | 'habits'; fresh: boolean; onReady?: () => void }) {
  const phase = usePhases(fresh, 1700, 2600, onReady)
  const [big, setBig] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const { Image, file } = PICTURES[id]
  return (
    <div className="l-gen">
      <Head working={phase !== 'done'} label={phase === 'done' ? 'Image created' : 'Creating image'}>
        {phase === 'done' && (
          <button type="button" className="l-gen-btn" onClick={() => svg.current && void savePng(svg.current, file)}>
            Download
          </button>
        )}
      </Head>
      <button
        type="button"
        className="l-gen-frame l-gen-square"
        disabled={phase !== 'done'}
        onClick={() => setBig(true)}
        aria-label="Open the picture full size"
      >
        {phase !== 'done' && (
          <span className="l-gen-cloud" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
        {phase !== 'making' && (
          <span className={phase === 'reveal' ? 'l-gen-reveal relative block' : 'relative block'}>
            <Image svgRef={svg} />
          </span>
        )}
      </button>
      {big && (
        <Lightbox onClose={() => setBig(false)}>
          <Image />
        </Lightbox>
      )}
    </div>
  )
}

/* ---------- video ---------- */

const VIDEO_STAGES = ['Writing the storyboard', 'Rendering frames', 'Adding the cursor', 'Encoding']

function Video({ clip, fresh, onReady }: { clip: string; fresh: boolean; onReady?: () => void }) {
  const phase = usePhases(fresh, 5200, 0, onReady)
  const [progress, setProgress] = useState(fresh ? 0 : 100)
  const round = ROUNDS.find((entry) => entry.media.name === clip)

  useEffect(() => {
    if (phase !== 'making') return
    const started = performance.now()
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / 5200)
      // Eased so it slows near the end, like a real render.
      setProgress(Math.round((1 - (1 - t) ** 2) * 100))
    }, 90)
    return () => window.clearInterval(timer)
  }, [phase])

  const stage = VIDEO_STAGES[Math.min(VIDEO_STAGES.length - 1, Math.floor(progress / 26))]
  return (
    <div className="l-gen">
      <Head working={phase !== 'done'} label={phase === 'done' ? 'Video ready' : `Generating video · ${progress}%`}>
        {phase === 'done' && (
          <a className="l-gen-btn" href={`/landing/${clip}.mp4`} download>
            Download
          </a>
        )}
      </Head>
      <div className="l-gen-frame l-gen-wide">
        {phase === 'making' ? (
          <span className="l-gen-render" aria-hidden="true">
            <span className="l-gen-cloud">
              <span />
              <span />
              <span />
            </span>
            <span className="l-gen-stage">{stage}</span>
            <span className="l-gen-bar">
              <span style={{ width: `${progress}%` }} />
            </span>
          </span>
        ) : (
          <video autoPlay muted loop playsInline controls preload="auto" poster={`/landing/${clip}.webp`} aria-label={round?.mediaLabel}>
            <source src={`/landing/${clip}.webm`} type="video/webm" />
            <source src={`/landing/${clip}.mp4`} type="video/mp4" />
          </video>
        )}
      </div>
      {phase === 'done' && round && <p className="l-gen-caption">{round.mediaLabel}</p>}
    </div>
  )
}

/* ---------- diagrams ---------- */

interface DiagramNode {
  x: number
  y: number
  w: number
  h: number
  label: string
  sub?: string
  tone?: 'accent' | 'soft'
}

interface DiagramEdge {
  d: string
  label?: string
  lx?: number
  ly?: number
  anchor?: 'start' | 'middle' | 'end'
}

interface DiagramSpec {
  name: string
  size: [number, number]
  nodes: DiagramNode[]
  edges: DiagramEdge[]
  mermaid: string
  alt: string
}

const DIAGRAMS: Record<'agent-loop' | 'url-shortener', DiagramSpec> = {
  'agent-loop': {
    name: 'agent-loop.mmd',
    size: [340, 480],
    alt: 'The agent loop: you send a scoped prompt, the agent picks a tool, writes wait for your review, the workspace runs pytest, the result goes back to the agent, and a submit ends in the scorecard',
    nodes: [
      { x: 70, y: 8, w: 200, h: 48, label: 'You', sub: 'one scoped prompt', tone: 'soft' },
      { x: 70, y: 92, w: 200, h: 48, label: 'Agent (LLM)', sub: 'picks the next tool', tone: 'accent' },
      { x: 40, y: 176, w: 260, h: 48, label: 'Tool call', sub: 'read_file · write_file · run_command' },
      { x: 70, y: 260, w: 200, h: 48, label: 'Your review', sub: 'writes wait for Accept', tone: 'soft' },
      { x: 70, y: 344, w: 200, h: 48, label: 'Workspace + pytest', sub: 'runs in your browser' },
      { x: 70, y: 428, w: 200, h: 48, label: 'Scorecard', sub: '5 dimensions, 1 to 4', tone: 'accent' },
    ],
    edges: [
      { d: 'M170 56 L170 88' },
      { d: 'M170 140 L170 172' },
      { d: 'M170 224 L170 256', label: 'writes', lx: 178, ly: 244, anchor: 'start' },
      { d: 'M170 308 L170 340' },
      { d: 'M270 368 C 326 368, 326 116, 274 116', label: 'result', lx: 316, ly: 246 },
      { d: 'M170 392 L170 424', label: 'submit', lx: 178, ly: 412, anchor: 'start' },
    ],
    mermaid: [
      'flowchart TD',
      '  You[You: one scoped prompt] --> Agent[Agent picks the next tool]',
      '  Agent --> Tool[Tool call: read_file, write_file, run_command]',
      '  Tool -->|writes| Review[Your review: accept or reject]',
      '  Review --> WS[Workspace + pytest]',
      '  WS -->|result| Agent',
      '  WS -->|submit| Score[Scorecard]',
    ].join('\n'),
  },
  'url-shortener': {
    name: 'url-shortener.mmd',
    size: [350, 404],
    alt: 'A URL shortener: client to load balancer to API servers, which read through a Redis cache backed by the database, take new codes from an ID generator, and send clicks to a queue',
    nodes: [
      { x: 100, y: 6, w: 150, h: 44, label: 'Client', sub: 'browser or app', tone: 'soft' },
      { x: 100, y: 82, w: 150, h: 44, label: 'Load balancer' },
      { x: 75, y: 158, w: 200, h: 48, label: 'API servers', sub: 'POST /urls · GET /:code', tone: 'accent' },
      { x: 8, y: 254, w: 150, h: 48, label: 'Cache', sub: 'Redis, hot codes' },
      { x: 182, y: 254, w: 150, h: 48, label: 'ID generator', sub: 'base62 ranges' },
      { x: 8, y: 350, w: 150, h: 48, label: 'Database', sub: 'code → long URL', tone: 'soft' },
      { x: 182, y: 350, w: 150, h: 48, label: 'Click queue', sub: 'analytics, async', tone: 'soft' },
    ],
    edges: [
      { d: 'M175 50 L175 80' },
      { d: 'M175 126 L175 156' },
      { d: 'M135 206 L98 251' },
      { d: 'M215 206 L252 251', label: 'new code', lx: 240, ly: 226, anchor: 'start' },
      { d: 'M83 302 L83 347', label: 'miss', lx: 91, ly: 328, anchor: 'start' },
      { d: 'M275 180 H342 V374 H335', label: 'clicks', lx: 308, ly: 172 },
    ],
    mermaid: [
      'flowchart TD',
      '  Client --> LB[Load balancer]',
      '  LB --> API[API servers]',
      '  API --> Cache[(Redis cache)]',
      '  Cache -->|miss| DB[(Database)]',
      '  API -->|new code| IDs[ID generator, base62 ranges]',
      '  API -->|clicks| Q[[Click queue]]',
    ].join('\n'),
  },
}

function Diagram({ id, fresh, onReady }: { id: 'agent-loop' | 'url-shortener'; fresh: boolean; onReady?: () => void }) {
  const spec = DIAGRAMS[id]
  const phase = usePhases(fresh, 900, 1700, onReady)
  const marker = `${useSafeId()}arrow`
  const [copied, setCopied] = useState(false)
  const [w, h] = spec.size

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(spec.mermaid)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard blocked. Nothing to undo.
    }
  }

  return (
    <div className="l-gen">
      <Head working={phase !== 'done'} label={phase === 'making' ? 'Drawing diagram' : spec.name}>
        {phase === 'done' && (
          <button type="button" className="l-gen-btn" onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy Mermaid'}
          </button>
        )}
      </Head>
      <div className="l-gen-frame l-gen-diagram">
        {phase === 'making' ? (
          <span className="l-gen-dots" aria-hidden="true" style={{ aspectRatio: `${w} / ${h}` }} />
        ) : (
          <svg viewBox={`0 0 ${w} ${h}`} className="l-dg" data-draw={phase === 'reveal'} role="img" aria-label={spec.alt}>
            <defs>
              <marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 Z" className="l-dg-head" />
              </marker>
            </defs>
            {spec.edges.map((edge, index) => (
              <g key={edge.d}>
                <path
                  d={edge.d}
                  pathLength={1}
                  className="l-dg-edge"
                  markerEnd={`url(#${marker})`}
                  style={{ '--d': `${200 + index * 170}ms` } as CSSProperties}
                />
                {edge.label && (
                  <text x={edge.lx} y={edge.ly} textAnchor={edge.anchor ?? 'middle'} className="l-dg-elabel" style={{ '--d': `${320 + index * 170}ms` } as CSSProperties}>
                    {edge.label}
                  </text>
                )}
              </g>
            ))}
            {spec.nodes.map((node, index) => (
              <g key={node.label} className="l-dg-node" data-tone={node.tone} style={{ '--d': `${index * 150}ms` } as CSSProperties}>
                <rect x={node.x} y={node.y} width={node.w} height={node.h} rx={12} />
                <text x={node.x + node.w / 2} y={node.y + (node.sub ? node.h / 2 - 3 : node.h / 2 + 4)} textAnchor="middle" className="l-dg-label">
                  {node.label}
                </text>
                {node.sub && (
                  <text x={node.x + node.w / 2} y={node.y + node.h / 2 + 13} textAnchor="middle" className="l-dg-sub">
                    {node.sub}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  )
}

/** One made thing under a chat answer. `fresh` plays its making; otherwise it shows finished. */
export function ArtifactView({ artifact, fresh, onReady }: { artifact: WelcomeArtifact; fresh: boolean; onReady?: () => void }) {
  switch (artifact.kind) {
    case 'image':
      return <Picture id={artifact.id} fresh={fresh} onReady={onReady} />
    case 'video':
      return <Video clip={artifact.clip} fresh={fresh} onReady={onReady} />
    case 'diagram':
      return <Diagram id={artifact.id} fresh={fresh} onReady={onReady} />
  }
}
