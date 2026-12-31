import type { CallToolResult } from '@modelcontextprotocol/server'

/** A tool result in words. An error is one the agent can do something about. */
export const say = (text: string, isError = false): CallToolResult => ({ content: [{ type: 'text', text }], ...(isError ? { isError } : {}) })

/** For a tool that looks something up and changes nothing. App directories want all three said. */
export const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
