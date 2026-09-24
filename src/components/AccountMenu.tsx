import { useEffect, useRef, useState } from 'react'
import { useAuth, signOut } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from './SignInPanel'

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
        <div className="animate-fade-up absolute right-0 mt-2 w-72 rounded-xl border border-line bg-surface p-4 shadow-lg">
          {session ? (
            <>
              <div className="text-sm font-medium text-ink">{session.user.email}</div>
              <p className="mt-1 text-xs text-muted">
                {STATE_LABEL[state] ?? 'Signed in'}
                {detail ? `: ${detail}` : ''}
              </p>
              <button
                type="button"
                onClick={() => {
                  void signOut()
                  setOpen(false)
                }}
                className="press mt-3 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink-soft hover:bg-surface-alt"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <div className="mb-3 text-sm font-medium text-ink">Sign in to run code</div>
              <SignInPanel compact />
            </>
          )}
        </div>
      )}
    </div>
  )
}
