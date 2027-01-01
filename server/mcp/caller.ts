import { CLIENT_INFO_META_KEY } from '@modelcontextprotocol/server'
import type { ServerContext } from '@modelcontextprotocol/server'
import { MAX_NAME_CHARS, UNNAMED } from '../../src/lib/agent/wire'
import type { Caller } from '../../src/lib/agent/wire'

/** Clients name themselves for machines. These are the ones people know by another name. */
const KNOWN: [RegExp, string][] = [
  [/claude[-_ ]?code/i, 'Claude Code'],
  [/codex/i, 'Codex'],
  [/cursor/i, 'Cursor'],
  [/visual studio code|vscode|vs code|copilot/i, 'VS Code'],
  [/gemini/i, 'Gemini CLI'],
  [/windsurf/i, 'Windsurf'],
  [/goose/i, 'Goose'],
  [/opencode/i, 'OpenCode'],
  [/\bzed\b/i, 'Zed'],
  [/chatgpt|openai/i, 'ChatGPT'],
  [/claude/i, 'Claude'],
]

const known = (text: string) => KNOWN.find(([pattern]) => pattern.test(text))?.[1]

/**
 * Who is calling. The 2026-07-28 protocol says so on every request. Older
 * clients say it once, in a handshake this server does not remember, so for
 * them the browser string has to do.
 */
export function callerOf(ctx: ServerContext): Caller {
  const envelope = ctx.mcpReq.envelope as Record<string, unknown> | undefined
  const info = envelope?.[CLIENT_INFO_META_KEY] as { name?: string; title?: string; version?: string } | undefined
  if (info?.name) return { name: known(info.name) ?? (info.title ?? info.name).slice(0, MAX_NAME_CHARS), ...(info.version ? { version: info.version } : {}) }
  return { name: known(ctx.http?.req?.headers.get('user-agent') ?? '') ?? UNNAMED }
}
