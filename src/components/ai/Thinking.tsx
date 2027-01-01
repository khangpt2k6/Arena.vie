import { statusLine, useLocalStatus } from '../../lib/ai/local/status'

/** What the chat says while nothing has arrived. A model on this computer has more to say than one far away. */
export function Thinking({ local }: { local: boolean }) {
  const line = statusLine(useLocalStatus())
  return <span className="text-[12px] text-muted tabular-nums">{(local && line) || 'Thinking'}...</span>
}
