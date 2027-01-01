/**
 * The tools somebody's own agent works a round with. None of them does
 * anything here: each call is carried to the tab that has the round open.
 */
import type { CallToolResult, McpServer, ServerContext } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { MAX_FILE_CHARS, codeOf, newCallId } from '../../src/lib/agent/wire'
import { callerOf } from './caller'
import type { Relay } from './relay'
import { READ_ONLY, say } from './say'

/** Under the 60 seconds most clients give a tool. An answer that takes longer is fetched with wait_for_answer. */
export const WAIT_MS = 45_000

/** For a client that wants to be told which tools it may use without asking. */
export const ROUND_TOOLS = ['join_round', 'list_files', 'read_file', 'edit_file', 'write_file', 'run_command', 'wait_for_answer', 'post_message'] as const


const code = z.string().max(40).describe('The round code the candidate gave you, like K7QF2-9MXTB')
const path = z.string().max(300).describe('Path inside the round, like src/cart.py')
const reason = z.string().max(2000).describe('One or two sentences for the candidate: what this edit does and why')

export function addRoundTools(server: McpServer, relay: Relay): void {
  const forward =
    (tool: string) =>
    async ({ code: typed, ...args }: { code: string } & Record<string, unknown>, ctx: ServerContext): Promise<CallToolResult> => {
      const round = codeOf(typed)
      if (!round) return say(`"${typed}" is not a round code. It looks like K7QF2-9MXTB, and the candidate finds it in the round under Agent.`, true)
      const id = newCallId()
      let reply
      try {
        reply = await relay.ask(round, { id, tool, args, by: callerOf(ctx) }, WAIT_MS, ctx.mcpReq.signal)
      } catch (error) {
        console.error('relay', error)
        return say('The connection to the round did not work. Try the same call once more in a few seconds.', true)
      }
      if (reply.state === 'answered') return say(reply.text, reply.text.startsWith('Error:'))
      if (reply.state === 'nobody') return say(`No round is open under ${round}. Ask the candidate to open the round in their browser, look under Agent, and read you the code there.`, true)
      const held = tool === 'wait_for_answer' && typeof args.id === 'string' ? args.id : id
      return say(
        tool === 'run_command'
          ? `Still running. Call wait_for_answer with id "${held}" for the output.`
          : `No answer yet, the candidate is still reading. Call wait_for_answer with id "${held}" and keep calling it until they decide. Do not send the edit again.`,
      )
    }

  server.registerTool(
    'join_round',
    {
      title: 'Join a round',
      description: 'Join a practice interview round on Arena.vie as the candidate\'s AI teammate. Call this first when somebody gives you a round code. Returns the task, the files and how to work there.',
      inputSchema: z.object({ code }),
      annotations: READ_ONLY,
    },
    forward('join_round'),
  )
  server.registerTool(
    'list_files',
    {
      title: 'List the files of the round',
      description: 'Every file in the round, as it stands now.',
      inputSchema: z.object({ code }),
      annotations: READ_ONLY,
    },
    forward('list_files'),
  )
  server.registerTool(
    'read_file',
    {
      title: 'Read a file of the round',
      description: 'One file of the round as it stands now, with the candidate\'s own changes in it.',
      inputSchema: z.object({ code, path }),
      annotations: READ_ONLY,
    },
    forward('read_file'),
  )
  server.registerTool(
    'edit_file',
    {
      title: 'Propose an edit',
      description: 'Replace one piece of text in a file of the round. The candidate sees the diff and says yes or no, and you get their answer. Prefer this over write_file for anything but a new or very short file.',
      inputSchema: z.object({
        code,
        path,
        old_text: z.string().min(1).max(MAX_FILE_CHARS).describe('The text to replace, exactly as it is in the file. It has to be there exactly once'),
        new_text: z.string().max(MAX_FILE_CHARS).describe('What goes there instead'),
        reason,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    forward('edit_file'),
  )
  server.registerTool(
    'write_file',
    {
      title: 'Propose a whole file',
      description: 'Create a file in the round, or replace all of one. The candidate sees the diff and says yes or no, and you get their answer.',
      inputSchema: z.object({ code, path, content: z.string().max(MAX_FILE_CHARS).describe('The whole new content of the file'), reason }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    forward('write_file'),
  )
  server.registerTool(
    'run_command',
    {
      title: 'Run the tests of the round',
      description: 'Run pytest, or python <file>.py, on the files of the round. It runs in a sandbox in the candidate\'s browser. Examples: "pytest", "pytest tests/test_cart.py -x", or "pytest --calls", which also lists what the first failing test called, with arguments and results.',
      inputSchema: z.object({ code, command: z.string().max(300) }),
      annotations: READ_ONLY,
    },
    forward('run_command'),
  )
  server.registerTool(
    'wait_for_answer',
    {
      title: 'Wait for the candidate',
      description: 'Wait for the answer to an edit the candidate is still reading, or to a slow command. Use the id you were given.',
      inputSchema: z.object({ code, id: z.string().max(20) }),
      annotations: READ_ONLY,
    },
    forward('wait_for_answer'),
  )
  server.registerTool(
    'post_message',
    {
      title: 'Write to the candidate',
      description: 'Put a short message in the round, for a plan before you start or what you found. The candidate has the round in front of them, so say there what matters there.',
      inputSchema: z.object({ code, text: z.string().min(1).max(4000) }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    forward('post_message'),
  )

  server.registerPrompt(
    'join',
    { title: 'Join my round', description: 'Bring this agent into the round that is open in your browser.', argsSchema: z.object({ code: z.string().describe('The code under Agent in the round') }) },
    ({ code: typed }) => ({
      messages: [{ role: 'user', content: { type: 'text', text: `Join my Arena.vie round with the code ${codeOf(typed) ?? typed}. Then tell me in one sentence what the task is, and wait for me to say where to start.` } }],
    }),
  )
}
