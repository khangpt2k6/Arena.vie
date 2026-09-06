import { useEffect, useRef, useState } from 'react'
import { useAuth, sendMagicLink, signOut } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'

const STATE_LABEL: Record<string, string> = {
  syncing: 'Syncing',
  ready: 'Synced',
  error: 'Sync failed',
}

export function AccountMenu() {
  const { session, state, detail } = useAuth()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null)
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

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim() || sending) return
    setSending(true)
    setNotice(await sendMagicLink(email.trim()))
    setSending(false)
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
              <div className="text-sm font-medium text-ink">Keep your progress</div>
              <p className="mt-1 text-xs leading-5 text-muted">
                Progress lives in this browser and dies with its site data. Sign in and it is kept
                against your account instead, on every machine you use.
              </p>
              <form onSubmit={submit} className="mt-3 space-y-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand-ring"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="press w-full rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {sending ? 'Sending...' : 'Email me a sign in link'}
                </button>
              </form>
              {notice && (
                <p
                  className={`mt-2 text-xs leading-4 ${notice.ok ? 'text-easy' : 'text-hard'}`}
                >
                  {notice.message}
                </p>
              )}
              <p className="mt-2 text-[11px] leading-4 text-muted">
                No password. The link signs you in and merges what is already here.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
