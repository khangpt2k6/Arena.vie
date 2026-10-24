import { useEffect, useState } from 'react'
import { storageStatus } from '../lib/storage'
import type { StorageStatus } from '../lib/storage'
import { Owl } from './Owl'

const MESSAGE: Record<Exclude<StorageStatus, 'ok'>, string> = {
  unavailable: 'Site data is blocked. Nothing will be saved.',
  full: 'Storage full. Export a backup and reset.',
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
    <div role="alert" className="animate-slide-in border-b border-hard/25 bg-hard/8 px-4 py-2">
      <div className="mx-auto flex max-w-[1600px] items-center gap-2.5 text-[13px] font-semibold text-hard">
        <Owl mood="sweat" size={30} motion="none" eager className="-my-1" />
        <span>{MESSAGE[status]}</span>
      </div>
    </div>
  )
}
