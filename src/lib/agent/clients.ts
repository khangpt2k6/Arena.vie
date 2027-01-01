import { siteOrigin } from '../desktop'

/** How each agent is told about this server. The address is the only thing that changes between them. */

/** The copy on GitHub Pages has no server of its own, so it hands out the main site's. */
export const MCP_URL = import.meta.env.BASE_URL !== '/' ? 'https://arenaofoop.vercel.app/mcp' : `${siteOrigin()}/mcp`

export type ClientKey = 'claude' | 'codex' | 'cursor' | 'vscode' | 'other'

export interface AgentClient {
  key: ClientKey
  name: string
  /** Pasted into a terminal, or into the client's settings. */
  line: string
  where: string
  /** Opens the client with everything filled in. */
  link?: string
}

export function agentClients(url: string): AgentClient[] {
  return [
    { key: 'claude', name: 'Claude Code', line: `claude mcp add --scope user --transport http arena ${url}`, where: 'In a terminal. Start a new session after.' },
    { key: 'codex', name: 'Codex', line: `codex mcp add arena --url ${url}`, where: 'In a terminal. Start a new session after.' },
    {
      key: 'cursor',
      name: 'Cursor',
      line: JSON.stringify({ mcpServers: { arena: { url } } }),
      where: 'In ~/.cursor/mcp.json, or with the button.',
      link: `cursor://anysphere.cursor-deeplink/mcp/install?name=arena&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`,
    },
    {
      key: 'vscode',
      name: 'VS Code',
      line: `code --add-mcp ${JSON.stringify(JSON.stringify({ name: 'arena', type: 'http', url }))}`,
      where: 'In a terminal, or with the button.',
      link: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'arena', type: 'http', url }))}`,
    },
    { key: 'other', name: 'Other', line: url, where: 'Add it as a remote (HTTP) MCP server. It needs no key.' },
  ]
}

const PICK_KEY = 'oop-arena.agent-client'

export function loadClient(): ClientKey {
  try {
    const saved = localStorage.getItem(PICK_KEY)
    return agentClients('').some((client) => client.key === saved) ? (saved as ClientKey) : 'claude'
  } catch {
    return 'claude'
  }
}

export function saveClient(key: ClientKey): void {
  try {
    localStorage.setItem(PICK_KEY, key)
  } catch {
    /* Blocked. The choice lasts for this visit. */
  }
}
