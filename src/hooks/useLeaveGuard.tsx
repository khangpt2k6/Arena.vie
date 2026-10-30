import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Owl } from '../components/Owl'

/**
 * Asks before leaving a round in progress.
 *
 * Closing or reloading the tab gets the browser's own prompt. Links inside the
 * app get a dialog instead: the app runs under a plain BrowserRouter, which has
 * no navigation blocker, so internal link clicks are caught on the way down
 * (capture phase) before React Router sees them. Returns the dialog to render.
 */
export function useLeaveGuard(active: boolean, detail: string): ReactNode {
  const navigate = useNavigate()
  const [target, setTarget] = useState<string | null>(null)

  useEffect(() => {
    if (!active) return
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // Older browsers only show the prompt when returnValue is set.
      event.returnValue = ''
    }
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      // Leaving the site is the browser prompt's job.
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname) return
      event.preventDefault()
      event.stopPropagation()
      const path = url.pathname.startsWith(base) ? url.pathname.slice(base.length) || '/' : url.pathname
      setTarget(path + url.search + url.hash)
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [active])

  useEffect(() => {
    if (!target) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTarget(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [target])

  if (!target) return null
  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-[70] grid place-items-center bg-[rgb(4_10_8/0.42)] px-4 backdrop-blur-[3px]"
      onClick={() => setTarget(null)}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        onClick={(event) => event.stopPropagation()}
        className="animate-pop-in relative w-full max-w-sm rounded-[20px] border border-line bg-surface p-6 text-center shadow-float"
      >
        <Owl mood="surprised" size={64} motion="pop" eager className="mx-auto -mt-1 mb-2" />
        <h2 id="leave-title" className="text-[17px] font-bold text-ink">
          Leave this round?
        </h2>
        <p className="mt-1.5 text-[13px] leading-[1.5] text-muted">{detail}</p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              const next = target
              setTarget(null)
              navigate(next)
            }}
            className="btn-outline press h-10 flex-1 text-[13px]"
          >
            Leave
          </button>
          <button type="button" autoFocus onClick={() => setTarget(null)} className="btn-amber press h-10 flex-1 text-[13px]">
            Keep working
          </button>
        </div>
      </div>
    </div>
  )
}
