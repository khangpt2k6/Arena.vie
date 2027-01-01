import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  buildTree,
  changes,
  deletedPaths,
  folders,
  normalizePath,
  splitWords,
  type Files,
  type TreeNode,
} from './workspaceState'
import { lineDiff } from './diff'

export interface TerminalRequest {
  /** Bumped for every request, so the same line can be asked for twice. */
  id: number
  line: string
}

interface Entry {
  id: number
  line: string
  output: string
  code: number | null
}

interface Props {
  project: string
  files: Files
  starter: Files
  /** Runs `python ...` or `pytest ...` against the files. */
  execute: (line: string) => Promise<{ output: string; code: number }>
  onOpen: (path: string) => void
  onCreate: (path: string) => void
  onDelete: (path: string) => void
  /** A line to type and run from outside, for the Run tests button. */
  request: TerminalRequest | null
  disabled?: boolean
  /** Reports whether a Python command is running, for the buttons above. */
  onBusy?: (busy: boolean) => void
}

const HELP = `Commands you can use here:

  pytest                 run every test in tests/
  pytest -k <word>       run only tests whose name contains <word>
  pytest <file>          run one test file, for example pytest tests/test_report.py
  pytest -x              stop at the first failure
  pytest --calls         also list what the first failing test called, with
                         arguments and results
  python <file> [args]   run a Python file, for example python main.py
  ls [folder]            list files
  tree                   show every file
  cat <file>             print a file
  code <file>            open a file in the editor
  touch <file>           create an empty file
  rm <file>              delete a file
  git status             list the files you changed
  git diff [file]        show what you changed
  clear                  clear the terminal (Ctrl+L)

Every command runs from the project root. Up and Down recall earlier
commands, Tab completes file names.
`

function treeText(nodes: TreeNode[], prefix = ''): string[] {
  const lines: string[] = []
  nodes.forEach((node, index) => {
    const last = index === nodes.length - 1
    lines.push(`${prefix}${last ? '`-- ' : '|-- '}${node.name}${node.kind === 'folder' ? '/' : ''}`)
    if (node.kind === 'folder') lines.push(...treeText(node.children, prefix + (last ? '    ' : '|   ')))
  })
  return lines
}

/** Colour a line of output by what it says, the way a real terminal's tools do. */
function tone(line: string): string {
  if (/^(E |FAILED|ERROR|Traceback|\w+Error\b|\w+Exception\b)/.test(line)) return 'text-hard'
  if (/^=+ .*\bfailed\b/.test(line) || /^=+ .*\berror/.test(line)) return 'text-hard font-semibold'
  if (/^=+ .*\bpassed\b/.test(line)) return 'text-easy font-semibold'
  if (/^_{3,}|^={3,}/.test(line)) return 'text-muted'
  if (/^\+ /.test(line)) return 'text-easy'
  if (/^- /.test(line)) return 'text-hard'
  return ''
}

export function Terminal({
  project,
  files,
  starter,
  execute,
  onOpen,
  onCreate,
  onDelete,
  request,
  disabled,
  onBusy,
}: Props) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useRef<string[]>([])
  const cursor = useRef(-1)
  const seq = useRef(0)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const handled = useRef<number | null>(null)

  const paths = Object.keys(files)
  const prompt = `arena:~/${project}$`

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [entries, busy])

  useEffect(() => {
    onBusy?.(busy)
  }, [busy, onBusy])

  const builtIn = useCallback(
    (words: string[]): { output: string; code: number } | null => {
      const [command, ...args] = words
      const allFolders = folders(paths)
      const fileArg = (verb: string) => {
        if (!args[0]) return { error: `${verb}: missing file name\n` }
        const path = normalizePath(args[0])
        if (path === null || path === '') return { error: `${verb}: not a valid path: ${args[0]}\n` }
        return { path }
      }

      switch (command) {
        case 'help':
          return { output: HELP, code: 0 }
        case 'pwd':
          return { output: `/home/arena/${project}\n`, code: 0 }
        case 'ls': {
          const target = normalizePath(args.find((arg) => !arg.startsWith('-')) ?? '')
          if (target === null) return { output: `ls: not a valid path\n`, code: 2 }
          if (target && target in files) return { output: `${target}\n`, code: 0 }
          if (target && !allFolders.has(target)) {
            return { output: `ls: cannot access '${target}': No such file or directory\n`, code: 2 }
          }
          const prefix = target ? `${target}/` : ''
          const names = new Set<string>()
          for (const path of paths) {
            if (!path.startsWith(prefix)) continue
            const rest = path.slice(prefix.length)
            const slash = rest.indexOf('/')
            names.add(slash === -1 ? rest : `${rest.slice(0, slash)}/`)
          }
          const sorted = [...names].sort((a, b) =>
            a.endsWith('/') === b.endsWith('/') ? a.localeCompare(b) : a.endsWith('/') ? -1 : 1,
          )
          return { output: sorted.length ? `${sorted.join('  ')}\n` : '', code: 0 }
        }
        case 'tree':
          return { output: `.\n${treeText(buildTree(paths)).join('\n')}\n`, code: 0 }
        case 'cat': {
          const parsed = fileArg('cat')
          if ('error' in parsed) return { output: parsed.error ?? '', code: 2 }
          if (!(parsed.path in files)) {
            const kind = allFolders.has(parsed.path) ? 'Is a directory' : 'No such file or directory'
            return { output: `cat: ${parsed.path}: ${kind}\n`, code: 1 }
          }
          const text = files[parsed.path]
          return { output: text.endsWith('\n') || !text ? text : `${text}\n`, code: 0 }
        }
        case 'code':
        case 'open': {
          const parsed = fileArg(command)
          if ('error' in parsed) return { output: parsed.error ?? '', code: 2 }
          if (!(parsed.path in files)) return { output: `${command}: ${parsed.path}: No such file\n`, code: 1 }
          onOpen(parsed.path)
          return { output: '', code: 0 }
        }
        case 'touch': {
          const parsed = fileArg('touch')
          if ('error' in parsed) return { output: parsed.error ?? '', code: 2 }
          if (allFolders.has(parsed.path)) return { output: `touch: ${parsed.path}: Is a directory\n`, code: 1 }
          if (!(parsed.path in files)) onCreate(parsed.path)
          return { output: '', code: 0 }
        }
        case 'rm': {
          const parsed = fileArg('rm')
          if ('error' in parsed) return { output: parsed.error ?? '', code: 2 }
          if (!(parsed.path in files)) {
            return { output: `rm: cannot remove '${parsed.path}': No such file\n`, code: 1 }
          }
          onDelete(parsed.path)
          return { output: '', code: 0 }
        }
        case 'git': {
          if (args[0] === 'status') {
            const changed = changes(starter, files)
            const gone = deletedPaths(starter, files)
            if (changed.size === 0 && gone.length === 0) {
              return { output: 'nothing to commit, working tree clean\n', code: 0 }
            }
            const lines = ['Changes:']
            for (const [path, kind] of changed) lines.push(`  ${kind === 'added' ? 'new file:' : 'modified:'}  ${path}`)
            for (const path of gone) lines.push(`  deleted:   ${path}`)
            return { output: `${lines.join('\n')}\n`, code: 0 }
          }
          if (args[0] === 'diff') {
            const only = args[1] ? normalizePath(args[1]) : null
            const targets = [...new Set([...changes(starter, files).keys(), ...deletedPaths(starter, files)])]
              .filter((path) => !only || path === only)
              .sort()
            const blocks = targets.map((path) =>
              [`--- a/${path}`, `+++ b/${path}`, ...lineDiff(starter[path] ?? '', files[path] ?? '')].join('\n'),
            )
            return { output: blocks.length ? `${blocks.join('\n\n')}\n` : '', code: 0 }
          }
          return { output: 'Only git status and git diff are available here.\n', code: 1 }
        }
        case 'pip':
        case 'pip3':
          return {
            output: 'Everything this project needs is already installed. It only uses the Python standard library.\n',
            code: 0,
          }
        case 'cd':
          return { output: 'cd is not needed here: every command runs from the project root.\n', code: 0 }
        case 'python':
        case 'python3':
        case 'pytest':
          return null
        default:
          return {
            output: `${command}: command not found. Type help to see the commands you can use.\n`,
            code: 127,
          }
      }
    },
    [files, onCreate, onDelete, onOpen, paths, project, starter],
  )

  const run = useCallback(
    async (line: string) => {
      const trimmed = line.trim()
      if (trimmed) {
        history.current = [...history.current.filter((entry) => entry !== trimmed), trimmed].slice(-50)
      }
      cursor.current = -1
      if (!trimmed) {
        setEntries((current) => [...current, { id: ++seq.current, line: '', output: '', code: 0 }])
        return
      }
      const words = splitWords(trimmed)
      if (words[0] === 'clear') {
        setEntries([])
        return
      }
      const answer = builtIn(words)
      if (answer) {
        setEntries((current) => [...current, { id: ++seq.current, line: trimmed, ...answer }])
        return
      }
      const id = ++seq.current
      setEntries((current) => [...current, { id, line: trimmed, output: '', code: null }])
      setBusy(true)
      try {
        const result = await execute(trimmed)
        setEntries((current) =>
          current.map((entry) => (entry.id === id ? { ...entry, output: result.output, code: result.code } : entry)),
        )
      } finally {
        setBusy(false)
        window.setTimeout(() => field.current?.focus(), 0)
      }
    },
    [builtIn, execute],
  )

  useEffect(() => {
    if (!request || handled.current === request.id || busy || disabled) return
    handled.current = request.id
    void run(request.line)
  }, [busy, disabled, request, run])

  const complete = () => {
    const words = input.split(' ')
    const last = words[words.length - 1]
    const candidates = [...paths, ...[...folders(paths)].map((folder) => `${folder}/`)]
      .filter((path) => path.startsWith(last) && path !== last)
      // Complete one level at a time, like bash.
      .map((path) => {
        const rest = path.slice(last.length)
        const slash = rest.indexOf('/')
        return slash === -1 ? path : path.slice(0, last.length + slash + 1)
      })
    const unique = [...new Set(candidates)]
    if (unique.length === 0) return
    let shared = unique[0]
    for (const candidate of unique) {
      while (!candidate.startsWith(shared)) shared = shared.slice(0, -1)
    }
    if (shared.length > last.length) {
      words[words.length - 1] = shared
      setInput(words.join(' '))
    } else if (unique.length > 1) {
      setEntries((current) => [
        ...current,
        { id: ++seq.current, line: input, output: `${unique.sort().join('  ')}\n`, code: 0 },
      ])
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (busy) return
      const line = input
      setInput('')
      void run(line)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const list = history.current
      if (!list.length) return
      cursor.current = cursor.current === -1 ? list.length - 1 : Math.max(0, cursor.current - 1)
      setInput(list[cursor.current])
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      const list = history.current
      if (cursor.current === -1) return
      cursor.current += 1
      if (cursor.current >= list.length) {
        cursor.current = -1
        setInput('')
      } else {
        setInput(list[cursor.current])
      }
    } else if (event.key === 'Tab') {
      event.preventDefault()
      complete()
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault()
      setEntries([])
    }
  }

  return (
    <div
      ref={scroller}
      onClick={() => {
        if (!window.getSelection()?.toString()) field.current?.focus()
      }}
      className="h-full min-h-0 cursor-text overflow-y-auto px-3 py-2 font-mono text-[12.5px] leading-[1.55] text-ink"
    >
      {entries.length === 0 && (
        <p className="mb-2 text-muted">
          Type <span className="font-semibold text-ink">pytest</span> to run the tests, or{' '}
          <span className="font-semibold text-ink">help</span> to see every command.
        </p>
      )}
      {entries.map((entry) => (
        <div key={entry.id} className="mb-1">
          <div className="whitespace-pre-wrap break-all">
            <span className="font-semibold text-brand-dark">{prompt}</span> {entry.line}
          </div>
          {entry.code === null ? (
            <div className="text-muted">Running...</div>
          ) : (
            entry.output &&
            entry.output
              .replace(/\n$/, '')
              .split('\n')
              .map((text, index) => (
                <div key={index} className={`whitespace-pre-wrap break-words ${tone(text)}`}>
                  {text || ' '}
                </div>
              ))
          )}
        </div>
      ))}
      <label className="flex items-center gap-2">
        <span className="shrink-0 font-semibold text-brand-dark">{prompt}</span>
        <input
          ref={field}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Terminal input"
          placeholder={busy ? 'running...' : disabled ? 'sign in to use the terminal' : ''}
          className="min-w-0 flex-1 bg-transparent font-mono text-[12.5px] text-ink outline-none placeholder:text-muted"
        />
      </label>
    </div>
  )
}
