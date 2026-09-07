import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'

/**
 * Composite is about one question being asked of a whole tree, so the tree is
 * the picture and every row carries its own answer. A directory shows the sum
 * of everything under it, which is the roll up happening in front of you.
 *
 * Folded from `cmd` rather than from `calls`: this problem builds many objects
 * and the recorded calls write arguments as `<FileNode>`, which cannot say
 * which file. The command line names the handles, so that is what we read.
 */

type Kind = 'dir' | 'file' | 'archive'

interface TNode {
  handle: string
  kind: Kind
  name: string
  /** Own bytes. Meaningless for a directory, which sums its children. */
  bytes: number
  /** Name to handle, mirroring the dict the reference keys by name. */
  children: Record<string, string>
}

interface State {
  nodes: Record<string, TNode>
  /** Handle the last command touched, so its row can flash. */
  touched: string | null
  message: string | null
  refused: boolean
}

function empty(): State {
  return { nodes: {}, touched: null, message: null, refused: false }
}

function sizeOf(state: State, handle: string): number {
  const node = state.nodes[handle]
  if (!node) return 0
  if (node.kind !== 'dir') return node.bytes
  return Object.values(node.children).reduce((total, child) => total + sizeOf(state, child), 0)
}

function countOf(state: State, handle: string): number {
  const node = state.nodes[handle]
  if (!node) return 0
  if (node.kind === 'file') return 1
  // The judge's archive claims two files inside itself, and a directory has to
  // take that on trust rather than looking inside.
  if (node.kind === 'archive') return 2
  return Object.values(node.children).reduce((total, child) => total + countOf(state, child), 0)
}

function ordered(node: TNode): string[] {
  return Object.keys(node.children)
    .sort()
    .map((name) => node.children[name])
}

function listing(state: State, handle: string, prefix: string): [string, number][] {
  const node = state.nodes[handle]
  if (!node) return []

  if (node.kind === 'file') return [[prefix + node.name, node.bytes]]
  if (node.kind === 'archive') {
    const half = Math.floor(node.bytes / 2)
    return [
      [`${prefix}${node.name}!/one`, half],
      [`${prefix}${node.name}!/two`, node.bytes - half],
    ]
  }

  const here = `${prefix}${node.name}/`
  return ordered(node).flatMap((child) => listing(state, child, here))
}

function render(state: State, handle: string, depth: number): string[] {
  const node = state.nodes[handle]
  if (!node) return []
  const pad = '  '.repeat(depth)

  if (node.kind === 'file') return [`${pad}${node.name} (${node.bytes})`]
  if (node.kind === 'archive') return [`${pad}${node.name} [${node.bytes}]`]

  return [
    `${pad}${node.name}/`,
    ...ordered(node).flatMap((child) => render(state, child, depth + 1)),
  ]
}

/** Walks a slash separated path from a directory, exactly as the reference does. */
function find(state: State, handle: string, path: string): string | null {
  const node = state.nodes[handle]
  if (!node) return null
  const parts = path.split('/').filter(Boolean)
  if (parts.length === 0) return handle
  if (node.kind !== 'dir') return null

  const child = node.children[parts[0]]
  if (child === undefined) return null
  if (parts.length === 1) return child
  // A leaf has no find to hand the rest of the path to.
  return state.nodes[child]?.kind === 'dir' ? find(state, child, parts.slice(1).join('/')) : null
}

function put(state: State, node: TNode): State {
  return { ...state, nodes: { ...state.nodes, [node.handle]: node } }
}

function attach(state: State, parent: string, child: string): State {
  const dir = state.nodes[parent]
  const node = state.nodes[child]
  if (!dir || !node) return state
  return {
    ...state,
    nodes: {
      ...state.nodes,
      [parent]: { ...dir, children: { ...dir.children, [node.name]: child } },
    },
  }
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  let next: State = { ...state, touched: null, message: null, refused: false }
  const out: string[] = []
  const [cmd, ...args] = traceStep.cmd.trim().split(/\s+/)

  switch (cmd) {
    case 'Dir':
      next = put(next, {
        handle: args[0],
        kind: 'dir',
        name: args[1],
        bytes: 0,
        children: {},
      })
      next = { ...next, touched: args[0] }
      break

    case 'File':
    case 'Archive':
      next = put(next, {
        handle: args[0],
        kind: cmd === 'File' ? 'file' : 'archive',
        name: args[1],
        bytes: Number(args[2]),
        children: {},
      })
      next = { ...next, touched: args[0] }
      break

    case 'Add':
      next = { ...attach(next, args[0], args[1]), touched: args[1] }
      break

    case 'TryAdd': {
      const dir = next.nodes[args[0]]
      const node = next.nodes[args[1]]
      if (dir && node && dir.children[node.name] !== undefined) {
        next = { ...next, message: `duplicate name: ${node.name}`, refused: true }
        out.push(`tryadd error duplicate name: ${node.name}`)
        break
      }
      next = { ...attach(next, args[0], args[1]), touched: args[1] }
      out.push('tryadd ok')
      break
    }

    case 'Remove': {
      const dir = next.nodes[args[0]]
      const present = dir?.children[args[1]] !== undefined
      if (dir && present) {
        const children = { ...dir.children }
        delete children[args[1]]
        next = put(next, { ...dir, children })
      }
      next = { ...next, touched: args[0], message: present ? null : `${args[1]} was not there` }
      out.push(`remove ${args[1]} ${present ? 'true' : 'false'}`)
      break
    }

    case 'Size':
      next = { ...next, touched: args[0] }
      out.push(`size ${args[0]} ${sizeOf(next, args[0])}`)
      break

    case 'Count':
      next = { ...next, touched: args[0] }
      out.push(`count ${args[0]} ${countOf(next, args[0])}`)
      break

    case 'Find': {
      const found = find(next, args[0], args[1])
      next = { ...next, touched: found }
      if (found === null) {
        next = { ...next, message: `${args[1]} is not there`, refused: true }
        out.push(`find ${args[1]} none`)
        break
      }
      out.push(`find ${args[1]} ${next.nodes[found].name} ${sizeOf(next, found)}`)
      break
    }

    case 'Largest': {
      // largest reports paths relative to the directory it was called on, so
      // that directory's own name is not part of them. Descending from its
      // children with an empty prefix is what drops it.
      const root = next.nodes[args[0]]
      const entries =
        root && root.kind === 'dir'
          ? ordered(root).flatMap((child) => listing(next, child, ''))
          : listing(next, args[0], '')
      const rows = entries
        // Biggest first, then by path so ties are stable.
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
        .slice(0, Number(args[1]))
        .map(([path, bytes]) => `${path}(${bytes})`)
      next = { ...next, touched: args[0] }
      out.push(`largest ${rows.join(' ') || '-'}`)
      break
    }

    case 'Render':
      next = { ...next, touched: args[0] }
      out.push(`render ${args[0]}`)
      for (const line of render(next, args[0], 0)) out.push(`  ${line}`)
      break
  }

  return { state: next, out }
}

/* ---------- view ---------- */

function FolderIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden>
      <path
        d="M1.8 4.2A1.2 1.2 0 0 1 3 3h2.7l1.2 1.4H13a1.2 1.2 0 0 1 1.2 1.2v6.2A1.2 1.2 0 0 1 13 13H3a1.2 1.2 0 0 1-1.2-1.2V4.2Z"
        fill="#fef3c7"
        stroke="#d97706"
      />
    </svg>
  )
}

function FileIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden>
      <path d="M4 2h5l3 3v9H4V2Z" fill="#e0f2fe" stroke="#0284c7" strokeLinejoin="round" />
      <path d="M9 2v3h3" stroke="#0284c7" strokeLinejoin="round" />
    </svg>
  )
}

function ArchiveIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.2" fill="#ede9fe" stroke="#7c3aed" />
      <path d="M7 3.5v10M2.5 7h11" stroke="#7c3aed" />
    </svg>
  )
}

function Row({
  state,
  handle,
  depth,
}: {
  state: State
  handle: string
  depth: number
}) {
  const node = state.nodes[handle]
  if (!node) return null
  const live = handle === state.touched
  const children = node.kind === 'dir' ? ordered(node) : []

  return (
    <>
      <div
        className={`flex items-center gap-1.5 rounded-md py-0.5 pr-2 transition-colors duration-300 ${
          live ? 'bg-brand-soft ring-1 ring-brand-ring' : ''
        }`}
        style={{ paddingLeft: 8 + depth * 18 }}
      >
        {node.kind === 'dir' ? (
          <FolderIcon />
        ) : node.kind === 'archive' ? (
          <ArchiveIcon />
        ) : (
          <FileIcon />
        )}
        <span className="font-mono text-[12px] text-ink">
          {node.name}
          {node.kind === 'dir' && '/'}
        </span>
        <span className="flex-1" />
        <span
          className={`font-mono text-[11px] tabular-nums ${
            node.kind === 'dir' ? 'font-semibold text-brand-dark' : 'text-muted'
          }`}
        >
          {sizeOf(state, handle)}
        </span>
      </div>

      {children.map((child) => (
        <Row key={child} state={state} handle={child} depth={depth + 1} />
      ))}
    </>
  )
}

function View({ state }: VisualViewProps<State>) {
  const handles = Object.keys(state.nodes)
  const attached = new Set(
    handles.flatMap((handle) => Object.values(state.nodes[handle].children)),
  )
  const roots = handles.filter((handle) => !attached.has(handle))

  if (handles.length === 0) {
    return <p className="py-10 text-center text-[13px] text-muted">Nothing built yet.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-2 text-[10px] font-semibold tracking-wide text-muted">
        <span>TREE</span>
        <span>SIZE ROLLED UP</span>
      </div>

      <div className="flex flex-col gap-0.5">
        {roots.map((handle) => (
          <Row key={handle} state={state} handle={handle} depth={0} />
        ))}
      </div>

      {state.message && (
        <div
          key={state.message}
          className={`animate-pop-in self-start rounded-full px-2.5 py-1 text-[11px] font-medium ${
            state.refused ? 'bg-hard/10 text-hard' : 'bg-surface-alt text-ink-soft'
          }`}
        >
          {state.message}
        </div>
      )}
    </div>
  )
}

export const adapter: VisualAdapter<State> = {
  empty,
  step,
  View,
  caption:
    'Every row answers the same question. A file answers for itself, a directory adds up its children, and nothing above either one has to know the difference.',
}
