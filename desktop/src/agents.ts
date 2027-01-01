/**
 * Finds the coding agents that are installed here and starts one in a
 * terminal, the way its owner would. The app never sees an account or a key:
 * it types a command and shows what comes back.
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import { promisify } from 'node:util'
import * as pty from 'node-pty'
import { ROUND_TOOLS } from '../../server/mcp/round'
import type { AgentKey, FoundAgent } from './bridge'

const run = promisify(execFile)
const WINDOWS = process.platform === 'win32'

interface Size {
  cols: number
  rows: number
}

interface Agent {
  name: string
  /** The command line for a round, with the address of the server on this computer. */
  args(url: string, words: string, folder: string): Promise<string[]>
}

const AGENTS: Record<AgentKey, Agent> = {
  claude: {
    name: 'Claude Code',
    async args(url, words, folder) {
      const config = join(folder, 'arena.mcp.json')
      await writeFile(config, JSON.stringify({ mcpServers: { arena: { type: 'http', url } } }))
      // Its question before each of these would be a second one about the same thing: an edit already waits in the round.
      return [words, '--mcp-config', config, '--strict-mcp-config', '--allowedTools', ROUND_TOOLS.map((tool) => `mcp__arena__${tool}`).join(',')]
    },
  },
  codex: {
    name: 'Codex',
    args: async (url, words) => ['-c', `mcp_servers.arena.url=${url}`, words],
  },
}

export const nameOf = (key: AgentKey) => AGENTS[key].name

let path: Promise<string> | null = null
/** An app started from the dock or the start menu on a Mac does not get the PATH a terminal has. */
function searchPath(): Promise<string> {
  return (path ??= (async () => {
    const own = process.env.PATH ?? ''
    const usual = WINDOWS ? [join(homedir(), '.local', 'bin'), join(process.env.APPDATA ?? homedir(), 'npm')] : [join(homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin']
    let shell = ''
    if (!WINDOWS) {
      try {
        const { stdout } = await run(process.env.SHELL ?? '/bin/sh', ['-ilc', 'printf "<%s>" "$PATH"'], { timeout: 5_000 })
        shell = /<([^>]*)>/.exec(stdout)?.[1] ?? ''
      } catch {
        /* A shell with a broken profile. The usual places are left. */
      }
    }
    return [...new Set([shell, own, usual.join(delimiter)].join(delimiter).split(delimiter).filter(Boolean))].join(delimiter)
  })())
}

async function locate(command: string): Promise<string | null> {
  const endings = WINDOWS ? ['.exe', '.cmd'] : ['']
  for (const folder of (await searchPath()).split(delimiter)) {
    for (const ending of endings) {
      const file = join(folder, command + ending)
      if (existsSync(file)) return file
    }
  }
  return null
}

/**
 * A .cmd file is a script for cmd.exe and cannot be started by itself. cmd.exe
 * takes one line, in quotes as a whole and around every part. All parts come
 * from this file, so none of them has a quote in it.
 */
const startable = (file: string, args: string[]): [string, string[] | string] =>
  file.endsWith('.cmd') ? ['cmd.exe', `/d /s /c "${[file, ...args].map((part) => `"${part}"`).join(' ')}"`] : [file, args]

async function versionOf(file: string): Promise<string | null> {
  const [command, args] = startable(file, ['--version'])
  try {
    const { stdout } = await run(command, typeof args === 'string' ? [args] : args, { timeout: 8_000, windowsHide: true, windowsVerbatimArguments: typeof args === 'string' })
    return /\d+\.\d+[\w.-]*/.exec(stdout)?.[0] ?? null
  } catch {
    // It is there, and says nothing about itself.
    return null
  }
}

export async function findAgents(): Promise<FoundAgent[]> {
  const found = await Promise.all(
    (Object.keys(AGENTS) as AgentKey[]).map(async (key): Promise<FoundAgent | null> => {
      const file = await locate(key)
      return file ? { key, name: AGENTS[key].name, version: await versionOf(file) } : null
    }),
  )
  return found.filter((agent) => agent !== null)
}

const terminals = new Map<number, pty.IPty>()
let count = 0

export async function startAgent(
  key: AgentKey,
  { url, code, folder, size, onOutput, onExit }: { url: string; code: string; folder: string; size: Size; onOutput(id: number, data: string): void; onExit(id: number, code: number): void },
): Promise<number> {
  const agent = AGENTS[key]
  const file = await locate(key)
  if (!file) throw new Error(`${agent.name} is not on this computer.`)
  await mkdir(folder, { recursive: true })
  const [command, args] = startable(file, await agent.args(url, `Join my Arena round with the code ${code}`, folder))
  const id = (count += 1)
  const terminal = pty.spawn(command, args, { name: 'xterm-256color', cwd: folder, ...size, env: { ...process.env, PATH: await searchPath() } as Record<string, string> })
  terminals.set(id, terminal)
  terminal.onData((data) => onOutput(id, data))
  terminal.onExit(({ exitCode }) => {
    terminals.delete(id)
    onExit(id, exitCode)
  })
  return id
}

export const typeInto = (id: number, data: string) => terminals.get(id)?.write(data)
export const resizeTo = (id: number, { cols, rows }: Size) => terminals.get(id)?.resize(cols, rows)

export function stopAgent(id: number): void {
  const terminal = terminals.get(id)
  terminals.delete(id)
  try {
    terminal?.kill()
  } catch {
    /* It ended by itself a moment ago. */
  }
}

export function stopAll(): void {
  for (const id of [...terminals.keys()]) stopAgent(id)
}
