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
    return <span className="hidden text-xs text-muted lg:block">Progress stays in this browser</span>
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="press flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-surface-alt"
      >
        {session ? (
          <>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                state === 'ready' ? 'bg-easy' : state === 'error' ? 'bg-hard' : 'bg-brand'
              }`}
            />
            <span className="max-w-[14ch] truncate">{session.user.email}</span>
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
                {detail ? `: ${detail}` : '. Progress follows this account to any machine.'}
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
              <p className="mt-2 text-[11px] leading-4 text-muted">
                Signing out leaves this browser's copy alone. Nothing is deleted.
              </p>
            </>
          ) : (
            <>
              <div className="text-sm font-medium text-ink">Sign in to practise</div>
              <p className="mt-1 mb-3 text-xs leading-5 text-muted">
                Reading a problem needs no account. Running and submitting code does, and it is
                what keeps your progress on every machine you use.
              </p>
              <SignInPanel compact />
            </>
          )}
        </div>
      )}
    </div>
  )
}
