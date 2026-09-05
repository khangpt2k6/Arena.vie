import { useEffect, useState } from 'react'
import { storageStatus } from '../lib/storage'
import type { StorageStatus } from '../lib/storage'

const MESSAGE: Record<Exclude<StorageStatus, 'ok'>, string> = {
  unavailable:
    'This browser is blocking site data, so nothing you do here will be remembered. A private window or a cookie blocker is the usual cause.',
  full: 'Local storage for this site is full. New progress will not be saved until you export a backup and reset.',
}

/**
 * Every write in the storage layer swallows its errors so the app keeps running.
 * That makes a blocked or full store completely invisible, which is the worst
 * way to find out. This says it out loud instead.
 */
export function StorageBanner() {
  const [status, setStatus] = useState<StorageStatus>('ok')

  useEffect(() => {
    setStatus(storageStatus())
  }, [])

  if (status === 'ok') return null

  return (
    <div className="animate-slide-in border-b border-hard/30 bg-hard/10 px-4 py-2">
      <div className="mx-auto flex max-w-[1600px] items-center gap-2 text-[13px] text-hard">
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden>
          <path d="M8 1.5 15 14H1L8 1.5Zm0 4.2a.8.8 0 0 0-.8.9l.3 3.2a.5.5 0 0 0 1 0l.3-3.2a.8.8 0 0 0-.8-.9Zm0 5.6a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z" />
        </svg>
        <span>{MESSAGE[status]}</span>
      </div>
    </div>
  )
}
