import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { buildTree, normalizePath, type Change, type TreeNode } from './workspaceState'

interface Props {
  paths: string[]
  changed: Map<string, Change>
  active: string | null
  onOpen: (path: string) => void
  onCreate: (path: string) => void
  onDelete: (path: string) => void
  onRevert: (path: string) => void
  readOnly?: boolean
}

/** A small coloured glyph per file type, the way an editor's explorer shows them. */
function FileIcon({ name }: { name: string }) {
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : ''
  const tone =
    ext === 'py'
      ? 'text-accent-1'
      : ext === 'md'
        ? 'text-accent-2'
        : ext === 'json'
          ? 'text-medium'
          : ext === 'csv'
            ? 'text-easy'
            : 'text-muted'
  const label = ext === 'py' ? 'py' : ext === 'md' ? 'M' : ext === 'json' ? '{}' : ext === 'csv' ? ',' : ''
  return (
    <span
      className={`grid h-4 w-4 shrink-0 place-items-center rounded-[3px] font-mono text-[8.5px] font-bold leading-none ${tone}`}
      aria-hidden
    >
      {label || (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
          <path d="M4 1.8h5.2L12.5 5v9.2H4V1.8Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-3 w-3 shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
      fill="none"
      aria-hidden
    >
      <path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const ROW =
  'group flex h-[26px] w-full min-w-0 items-center gap-1.5 rounded-md pr-1.5 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-brand'

export function FileTree({ paths, changed, active, onOpen, onCreate, onDelete, onRevert, readOnly }: Props) {
  const tree = useMemo(() => buildTree(paths), [paths])
  const [closed, setClosed] = useState<Set<string>>(() => new Set())
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  const toggle = (path: string) =>
    setClosed((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })

  const folderChanged = (path: string) => [...changed.keys()].some((file) => file.startsWith(`${path}/`))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const path = normalizePath(draft)
    if (!path) {
      setError('Use a path like shop/rules/new_rule.py')
      return
    }
    if (paths.includes(path)) {
      setError('That file already exists')
      return
    }
    if (paths.some((file) => file.startsWith(`${path}/`))) {
      setError('That is a folder')
      return
    }
    onCreate(path)
    setCreating(false)
    setDraft('')
    setError('')
  }

  const render = (nodes: TreeNode[], depth: number) =>
    nodes.map((node) => {
      const indent = { paddingLeft: `${6 + depth * 12}px` }
      if (node.kind === 'folder') {
        const open = !closed.has(node.path)
        return (
          <li key={node.path}>
            <button type="button" onClick={() => toggle(node.path)} className={`${ROW} text-ink-soft hover:bg-surface-alt`} style={indent} aria-expanded={open}>
              <Chevron open={open} />
              <span className="truncate font-medium">{node.name}</span>
              {folderChanged(node.path) && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-medium" aria-label="has changes" />}
            </button>
            {open && <ul>{render(node.children, depth + 1)}</ul>}
          </li>
        )
      }
      const change = changed.get(node.path)
      const selected = node.path === active
      return (
        <li key={node.path} className="relative">
          <button
            type="button"
            onClick={() => onOpen(node.path)}
            className={`${ROW} ${selected ? 'bg-brand-soft text-ink' : 'text-ink-soft hover:bg-surface-alt'}`}
            style={{ paddingLeft: `${18 + depth * 12}px` }}
            title={node.path}
          >
            <FileIcon name={node.name} />
            <span className={`truncate ${change === 'added' ? 'text-easy' : change === 'modified' ? 'text-medium' : ''}`}>
              {node.name}
            </span>
            {change && (
              <span
                className={`ml-auto shrink-0 pl-1 font-mono text-[10.5px] font-bold group-hover:opacity-0 ${change === 'added' ? 'text-easy' : 'text-medium'}`}
                title={change === 'added' ? 'New file' : 'Modified'}
              >
                {change === 'added' ? 'U' : 'M'}
              </span>
            )}
          </button>
          {change && !readOnly && (
            <button
              type="button"
              onClick={() => (change === 'added' ? onDelete(node.path) : onRevert(node.path))}
              className="press absolute top-1/2 right-1 hidden -translate-y-1/2 rounded px-1 text-[10.5px] font-semibold text-muted hover:bg-surface hover:text-ink group-hover:block focus-visible:block"
              title={change === 'added' ? 'Delete this file' : 'Undo every change to this file'}
            >
              {change === 'added' ? 'Delete' : 'Revert'}
            </button>
          )}
        </li>
      )
    })

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-1 border-b border-line px-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Explorer</span>
        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              setCreating((value) => !value)
              setError('')
            }}
            className="press ml-auto grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-surface-alt hover:text-ink"
            title="New file"
            aria-label="New file"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="M4 1.8h5.2L12.5 5v9.2H4V1.8Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M8.2 7.2v4.2M6.1 9.3h4.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {creating && (
        <form onSubmit={submit} className="shrink-0 border-b border-line px-2 py-2">
          <input
            autoFocus
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setCreating(false)
            }}
            placeholder="folder/new_file.py"
            aria-label="New file path"
            className="w-full rounded-md border border-line bg-surface px-2 py-1 font-mono text-[12px] text-ink outline-none focus:border-brand"
          />
          {error && <p className="mt-1 text-[11px] font-medium text-hard">{error}</p>}
        </form>
      )}
      <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5">{render(tree, 0)}</ul>
    </div>
  )
}
