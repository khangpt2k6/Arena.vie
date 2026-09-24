import { NODES, type NodeState, type PipelineState } from './pipeline'
import './leetcode.css'

const NODE_STYLE: Record<NodeState, string> = {
  idle: 'border-line bg-surface text-muted',
  active: 'lc-node-active border-brand bg-brand-soft text-brand-dark',
  done: 'border-brand bg-brand text-on-brand',
  skipped: 'border-line-strong bg-surface-alt text-ink-soft',
  error: 'border-hard bg-hard/10 text-hard',
}

function glyph(state: NodeState, index: number): string {
  if (state === 'done') return '✓'
  if (state === 'error') return '!'
  if (state === 'skipped') return '↷'
  return String(index + 1)
}

export function PipelineStrip({ state }: { state: PipelineState }) {
  return (
    <ol className="flex shrink-0 items-start overflow-x-auto px-5 pb-1 pt-4" aria-label="Import progress">
      {NODES.map((node, index) => {
        const status = state.nodes[node.id]
        const next = NODES[index + 1]
        const nextStatus = next ? state.nodes[next.id] : 'idle'
        const flowing = status === 'active' || nextStatus === 'active'
        const filled = nextStatus === 'done' || nextStatus === 'skipped'
        return (
          <li key={node.id} className={`flex items-start ${next ? 'flex-1' : ''}`}>
            <div className="flex w-[72px] shrink-0 flex-col items-center text-center">
              <span
                className={`grid h-9 w-9 place-items-center rounded-full border text-[12px] font-bold transition-colors duration-300 ${NODE_STYLE[status]}`}
                aria-label={`${node.label}: ${status}`}
              >
                {glyph(status, index)}
              </span>
              <span className="mt-1.5 text-[11px] font-semibold text-ink-soft">{node.label}</span>
              <span className="mt-0.5 line-clamp-2 min-h-[13px] break-words text-[10px] leading-[13px] text-muted">
                {state.notes[node.id] ?? ''}
              </span>
            </div>
            {next && (
              <span
                className={`relative mt-[18px] h-px min-w-[12px] flex-1 ${
                  filled ? 'bg-brand' : 'bg-[repeating-linear-gradient(90deg,var(--color-line-strong)_0_4px,transparent_4px_8px)]'
                }`}
                aria-hidden="true"
              >
                {flowing && <span className="lc-packet" />}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
