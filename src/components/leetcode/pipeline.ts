import type { ImportEvent, ImportStep } from '../../../supabase/functions/_shared/leetcode'

/** The six stops an import passes through, driven only by real events. */

export type NodeId = 'site' | 'graphql' | 'parser' | 'model' | 'pyodide' | 'room'
export type NodeState = 'idle' | 'active' | 'done' | 'error' | 'skipped'

export const NODES: readonly { id: NodeId; label: string }[] = [
  { id: 'site', label: 'leetcode.com' },
  { id: 'graphql', label: 'GraphQL' },
  { id: 'parser', label: 'Parser' },
  { id: 'model', label: 'Model' },
  { id: 'pyodide', label: 'Pyodide' },
  { id: 'room', label: 'Room' },
]

export interface PipelineState {
  nodes: Record<NodeId, NodeState>
  notes: Partial<Record<NodeId, string>>
}

export type PipelineAction =
  | ImportEvent
  | { step: 'pyodide'; status: 'start' | 'done'; detail?: string }
  | { step: 'ready' }
  | { step: 'fail'; message: string }
  | { step: 'reset' }

const STEP_NODE: Record<ImportStep, NodeId> = {
  resolve: 'site',
  fetch: 'graphql',
  parse: 'parser',
  cache: 'model',
  generate: 'model',
}

export function initialPipeline(): PipelineState {
  return {
    nodes: { site: 'idle', graphql: 'idle', parser: 'idle', model: 'idle', pyodide: 'idle', room: 'idle' },
    notes: {},
  }
}

function mark(state: PipelineState, id: NodeId, value: NodeState, note?: string): PipelineState {
  return {
    nodes: { ...state.nodes, [id]: value },
    notes: note === undefined ? state.notes : { ...state.notes, [id]: note },
  }
}

function failAt(state: PipelineState, message: string): PipelineState {
  const target =
    NODES.find((node) => state.nodes[node.id] === 'active') ??
    NODES.find((node) => state.nodes[node.id] === 'idle') ??
    NODES[NODES.length - 1]
  return mark(state, target.id, 'error', message)
}

export function advance(state: PipelineState, action: PipelineAction): PipelineState {
  switch (action.step) {
    case 'reset':
      return initialPipeline()
    case 'result':
      return state
    case 'ready':
      return mark(state, 'room', 'done', 'ready')
    case 'error':
    case 'fail':
      return failAt(state, action.message)
    case 'pyodide':
      return mark(state, 'pyodide', action.status === 'start' ? 'active' : 'done', action.detail)
    default: {
      const id = STEP_NODE[action.step]
      if (action.step === 'cache') return mark(state, id, 'skipped', action.detail ?? 'cached')
      if (action.status === 'done') return mark(state, id, 'done', action.detail)
      // A start reopens this node and everything after it. That is what a
      // random spin looks like when it skips an unsupported problem.
      const from = NODES.findIndex((node) => node.id === id)
      const next = initialPipeline()
      NODES.forEach((node, index) => {
        if (index < from) {
          next.nodes[node.id] = state.nodes[node.id]
          if (state.notes[node.id] !== undefined) next.notes[node.id] = state.notes[node.id]
        }
      })
      next.nodes[id] = 'active'
      if (action.detail !== undefined) next.notes[id] = action.detail
      return next
    }
  }
}
