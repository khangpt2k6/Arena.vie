import { useEffect, useRef, useState } from 'react'
import { useAuth, signOut } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from './SignInPanel'
import { Owl } from './Owl'

const STATE_LABEL: Record<string, string> = {
  syncing: 'Syncing',
  ready: 'Synced',
  error: 'Sync failed',
}

export function AccountMenu() {
  const { session, state, detail } = useAuth()
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  // Without credentials the app is exactly what it was, so say that rather
  // than offering a sign in that cannot work.
  if (!isSupabaseConfigured) {
    return <span className="hidden text-xs text-muted lg:block">Saved locally</span>
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={session ? `Account: ${session.user.email ?? 'signed in'}` : undefined}
        title={session?.user.email ?? undefined}
        className={`btn-icon press relative ${session ? '' : 'px-3.5'}`}
      >
        {session ? (
          <>
            {/* An initial rather than the address: the menu says the rest. */}
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-[13px] font-bold uppercase text-brand-dark">
              {(session.user.email ?? '?').charAt(0)}
            </span>
            <span
              aria-hidden="true"
              className={`absolute -right-px -bottom-px h-2.5 w-2.5 rounded-full ring-2 ring-surface ${
                state === 'ready' ? 'bg-easy' : state === 'error' ? 'bg-hard' : 'bg-brand'
              }`}
            />
          </>
        ) : (
          'Sign in'
        )}
      </button>

      {open && (
        <div className="animate-pop-in absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] origin-top-right rounded-2xl border border-line bg-surface p-4 shadow-float">
          {session ? (
            <>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-[15px] font-bold uppercase text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
                  {(session.user.email ?? '?').charAt(0)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-ink">{session.user.email}</div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-muted">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        state === 'ready' ? 'bg-easy' : state === 'error' ? 'bg-hard' : 'bg-brand'
                      }`}
                    />
                    <span className="truncate">
                      {STATE_LABEL[state] ?? 'Signed in'}
                      {detail ? `: ${detail}` : ''}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void signOut()
                  setOpen(false)
                }}
                className="btn-outline press mt-4 h-9 w-full text-[13px]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2 text-[15px] font-bold tracking-[-0.01em] text-ink">
                <Owl mood="laptop" size={44} motion="pop" eager className="-my-2" />
                Sign in to run code
              </div>
              <SignInPanel compact />
            </>
          )}
        </div>
      )}
    </div>
  )
}
