import { useMemo, useState } from 'react'
import { MCP_URL, agentClients, loadClient, saveClient } from '../../lib/agent/clients'
import type { ClientKey } from '../../lib/agent/clients'
import { CopyLine } from '../CopyLine'

/** The one line that tells an agent where Arena is, for whichever agent somebody uses. */
export function AgentClients({ large = false }: { large?: boolean }) {
  const [picked, setPicked] = useState<ClientKey>(loadClient)
  const clients = useMemo(() => agentClients(MCP_URL), [])
  const client = clients.find((entry) => entry.key === picked) ?? clients[0]
  return (
    <div className={`flex flex-col ${large ? 'gap-2.5' : 'gap-1.5'}`}>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Which agent you use">
        {clients.map((entry) => (
          <button
            key={entry.key}
            type="button"
            role="radio"
            aria-checked={entry.key === client.key}
            onClick={() => {
              setPicked(entry.key)
              saveClient(entry.key)
            }}
            className={`press rounded-full font-semibold ring-1 ring-inset ${large ? 'px-3.5 py-1.5 text-[13.5px]' : 'px-2.5 py-1 text-[11.5px]'} ${entry.key === client.key ? 'bg-brand-soft text-ink ring-brand-ring' : 'text-muted ring-line hover:text-ink'}`}
          >
            {entry.name}
          </button>
        ))}
      </div>
      <CopyLine text={client.line} label="the line for your agent" large={large} />
      <span className={`flex flex-wrap items-center gap-2 text-muted ${large ? 'text-[13.5px]' : 'text-[11.5px]'}`}>
        {client.link && (
          <a href={client.link} className={`btn-outline press ${large ? 'h-9' : 'h-7 px-3 text-[11.5px]'}`}>
            Add to {client.name}
          </a>
        )}
        {client.where}
      </span>
    </div>
  )
}
