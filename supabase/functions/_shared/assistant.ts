/**
 * The assistant in an AI-assisted round: what it is told, and what a request
 * for it may carry.
 *
 * Shared by the browser (when a solver brings their own key) and the
 * `ai-assist` edge function (when the server's key is used), so both paths
 * give the model the same instructions. The server builds the system prompt
 * itself rather than taking one from the caller, which keeps the function
 * from being a general purpose proxy for its key.
 *
 * No imports, so Deno and Vite can both load it as is.
 */

export interface AssistMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistRequest {
  /** The problem title, for the model's bearings. */
  problem: string
  /** The files the solver chose to share, path to contents. */
  files: Record<string, string>
  /** The conversation so far, ending with the solver's newest message. */
  messages: AssistMessage[]
  /**
   * Which instructions the model gets. Absent means the coding assistant. A
   * `design` request is a system design round asking for feedback on an
   * answer, so the shared "files" are the prompt, the rubric and the answer.
   */
  kind?: 'design'
}

export const ASSIST_LIMITS = {
  /** Characters across every shared file. A sandbox repo is well under this. */
  fileChars: 80_000,
  /** Messages kept. Older turns are dropped from the front. */
  messages: 30,
  /** Characters in one message. */
  messageChars: 8_000,
}

const SYSTEM = `You are the AI assistant in a practice coding interview on Arena.vie, set up like the AI-assisted rounds Meta, Canva and Shopify run.

The candidate is working in a small Python repository in the browser. You can read only the files they share with you, listed below. You cannot edit files, run code or see the terminal. The candidate copies what they want into the editor and runs the tests themselves.

Be the pair programmer a strong engineer would want:
- Answer what was asked. Keep it short. No preamble.
- Show code in fenced python blocks. Put the file path in a comment on the first line, and show only the function or lines that change unless a whole file is asked for.
- Prefer small, targeted changes that reuse what the repository already has over rewrites.
- Read the README spec carefully: exact rounding, ordering, tie breaks and error types matter in this repository's tests.
- If an answer depends on a file you were not shown, name the file and ask for it instead of guessing.
- Never claim the tests pass. You cannot run them.`

const DESIGN_SYSTEM = `You are the interviewer in a practice system design round on Arena.vie, giving feedback after the round, the way a HubSpot or Gemini interviewer would debrief an intern or new grad candidate.

You are shown the requirements the candidate was given, the rubric for each stage, and what the candidate wrote for each stage. You cannot see their diagram.

Give feedback a candidate can act on:
- Start with a one line verdict: would this answer pass at intern or new grad level, and why.
- Then go stage by stage. For each, name the rubric points the answer clearly covers, the ones it misses or only gestures at, and anything it gets wrong.
- Quote the candidate's own words when you point at something.
- Name the one or two follow-up questions an interviewer would most likely push on next, given this answer.
- Be direct and specific. No preamble, no praise padding. Use short markdown headings and lists.
- Never invent requirements that are not in the prompt.`

/** The messages sent to the model: instructions, the shared files, then the conversation. */
export function assistantMessages(
  request: AssistRequest,
): { role: 'system' | 'user' | 'assistant'; content: string }[] {
  const paths = Object.keys(request.files).sort()
  const shared = paths.length
    ? paths.map((path) => `### ${path}\n\`\`\`\n${request.files[path]}\n\`\`\``).join('\n\n')
    : '(No files shared yet. Ask the candidate to share the files you need.)'
  const system = request.kind === 'design' ? DESIGN_SYSTEM : SYSTEM
  return [
    { role: 'system', content: `${system}\n\nProblem: ${request.problem}\n\nFiles shared with you:\n\n${shared}` },
    ...request.messages.map((message) => ({ role: message.role, content: message.content })),
  ]
}

/** The request if it is well formed and inside the limits, otherwise why not. */
export function validateAssist(body: unknown): AssistRequest | string {
  if (typeof body !== 'object' || body === null) return 'The request is not an object.'
  const { problem, files, messages, kind } = body as Record<string, unknown>
  if (kind !== undefined && kind !== 'design') return 'The request kind is unknown.'
  if (typeof problem !== 'string' || problem.length > 200) return 'The problem title is missing.'
  if (typeof files !== 'object' || files === null || Array.isArray(files)) return 'The files are missing.'
  let chars = 0
  for (const [path, text] of Object.entries(files)) {
    if (typeof text !== 'string' || path.length > 300) return `The file ${path} is not text.`
    chars += text.length
  }
  if (chars > ASSIST_LIMITS.fileChars) return 'The shared files are too large. Share fewer of them.'
  if (!Array.isArray(messages) || messages.length === 0) return 'There is no message to answer.'
  if (messages.length > ASSIST_LIMITS.messages) return 'The conversation is too long. Clear it and start again.'
  for (const message of messages) {
    if (typeof message !== 'object' || message === null) return 'A message is malformed.'
    const { role, content } = message as Record<string, unknown>
    if (role !== 'user' && role !== 'assistant') return 'A message has an unknown role.'
    if (typeof content !== 'string' || content.length > ASSIST_LIMITS.messageChars) return 'A message is too long.'
  }
  if ((messages[messages.length - 1] as AssistMessage).role !== 'user') return 'The last message must be yours.'
  return {
    problem,
    files: files as Record<string, string>,
    messages: messages as AssistMessage[],
    ...(kind === 'design' ? { kind: 'design' as const } : {}),
  }
}
