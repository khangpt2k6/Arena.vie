/**
 * Pure helpers for a codebase problem's files: the tree the explorer draws,
 * what changed against the starter, and the draft that is saved between
 * visits. Nothing here touches React or storage.
 */

export type Files = Record<string, string>

export interface TreeNode {
  name: string
  /** Full path from the project root, forward slashes. */
  path: string
  kind: 'file' | 'folder'
  children: TreeNode[]
}

/** Folders first, then files, each alphabetical, the way VS Code sorts. */
export function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', kind: 'folder', children: [] }
  for (const path of paths) {
    const parts = path.split('/')
    let node = root
    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1
      const at = parts.slice(0, index + 1).join('/')
      let child = node.children.find((entry) => entry.name === part && entry.kind === (isFile ? 'file' : 'folder'))
      if (!child) {
        child = { name: part, path: at, kind: isFile ? 'file' : 'folder', children: [] }
        node.children.push(child)
      }
      node = child
    })
  }
  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) =>
      a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1,
    )
    for (const node of nodes) sort(node.children)
  }
  sort(root.children)
  return root.children
}

/** Every folder that holds at least one file, for the terminal's ls and cd-less paths. */
export function folders(paths: string[]): Set<string> {
  const found = new Set<string>()
  for (const path of paths) {
    const parts = path.split('/')
    for (let index = 1; index < parts.length; index += 1) found.add(parts.slice(0, index).join('/'))
  }
  return found
}

export function monacoLanguage(path: string): string {
  if (path.endsWith('.py')) return 'python'
  if (path.endsWith('.md')) return 'markdown'
  if (path.endsWith('.json')) return 'json'
  return 'plaintext'
}

export type Change = 'modified' | 'added'

/** What the solver changed against the starter. Deleted files are not listed here. */
export function changes(starter: Files, files: Files): Map<string, Change> {
  const found = new Map<string, Change>()
  for (const [path, text] of Object.entries(files)) {
    if (!(path in starter)) found.set(path, 'added')
    else if (starter[path] !== text) found.set(path, 'modified')
  }
  return found
}

export function deletedPaths(starter: Files, files: Files): string[] {
  return Object.keys(starter).filter((path) => !(path in files))
}

interface Draft {
  v: 1
  changed: Files
  deleted: string[]
}

/**
 * The draft is only what differs from the starter, so a file the problem
 * later fixes or improves still reaches someone who never touched it.
 */
export function encodeDraft(starter: Files, files: Files): string {
  const changed: Files = {}
  for (const path of changes(starter, files).keys()) changed[path] = files[path]
  const draft: Draft = { v: 1, changed, deleted: deletedPaths(starter, files) }
  return JSON.stringify(draft)
}

export function decodeDraft(starter: Files, raw: string | undefined): Files {
  if (!raw) return { ...starter }
  try {
    const draft = JSON.parse(raw) as Partial<Draft>
    if (draft.v !== 1 || typeof draft.changed !== 'object' || !draft.changed) return { ...starter }
    const files: Files = { ...starter, ...draft.changed }
    for (const path of draft.deleted ?? []) delete files[path]
    return files
  } catch {
    return { ...starter }
  }
}

/** A path typed in the terminal or the new file box, cleaned up, or null when it is not one. */
export function normalizePath(input: string): string | null {
  const parts: string[] = []
  for (const part of input.trim().replace(/\\/g, '/').split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (parts.length === 0) return null
      parts.pop()
      continue
    }
    if (!/^[\w.@-]+$/.test(part)) return null
    parts.push(part)
  }
  return parts.length ? parts.join('/') : ''
}

/**
 * Split a shell line into words, honouring single and double quotes.
 * Enough for `python main.py "two words"`; there are no pipes or variables.
 */
export function splitWords(line: string): string[] {
  const words: string[] = []
  let current = ''
  let quote: string | null = null
  let started = false
  for (const char of line) {
    if (quote) {
      if (char === quote) quote = null
      else current += char
    } else if (char === '"' || char === "'") {
      quote = char
      started = true
    } else if (/\s/.test(char)) {
      if (started || current) words.push(current)
      current = ''
      started = false
    } else {
      current += char
    }
  }
  if (started || current) words.push(current)
  return words
}
