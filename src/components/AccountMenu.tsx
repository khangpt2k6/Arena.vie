import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, signOut } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { profileOf } from '../lib/profile'
import { usePlan } from '../lib/plan'
import { SignInPanel } from './SignInPanel'
import { Owl } from './Owl'
import { ProfileAvatar } from './ProfileAvatar'
import { ProfileEditor } from './ProfileEditor'

const STATE_LABEL: Record<string, string> = {
  syncing: 'Syncing',
  ready: 'Synced',
  error: 'Sync failed',
}

export function AccountMenu() {
  const { session, state, detail } = useAuth()
  const plan = usePlan()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const profile = session ? profileOf(session.user) : null

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false)
        setEditing(false)
      }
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
        onClick={() => {
          setOpen((value) => !value)
          setEditing(false)
        }}
        aria-expanded={open}
        aria-label={session && profile ? `Account: ${profile.name}` : undefined}
        title={session?.user.email ?? undefined}
        className={`btn-icon press relative ${session ? '' : 'px-3.5'}`}
      >
        {session && profile ? (
          <>
            {/* The avatar rather than the address: the menu says the rest. */}
            <ProfileAvatar profile={profile} size={28} />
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
        <div
          className={`animate-pop-in absolute right-0 z-40 mt-2 origin-top-right rounded-2xl border border-line bg-surface shadow-float ${
            session ? 'w-[min(20rem,calc(100vw-2rem))] p-4' : 'w-[min(22.5rem,calc(100vw-2rem))] p-5'
          }`}
        >
          {session && profile && editing ? (
            <ProfileEditor profile={profile} onDone={() => setEditing(false)} />
          ) : session && profile ? (
            <>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="press shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  aria-label="Edit profile"
                  title="Edit profile"
                >
                  <ProfileAvatar profile={profile} size={44} />
                </button>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-bold text-ink">{profile.name}</div>
                  <div className="truncate text-[12px] text-muted">{session.user.email}</div>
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
              {plan.status === 'ready' && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-surface-alt/80 px-3 py-2 ring-1 ring-inset ring-line">
                  <span className="flex-1 text-[12.5px] font-semibold text-ink-soft">
                    {plan.admin ? 'Admin · VIP' : plan.vip ? 'VIP' : 'Free plan'}
                  </span>
                  {plan.admin ? (
                    <Link to="/admin" onClick={() => setOpen(false)} className="text-[12.5px] font-bold text-brand-dark hover:underline">
                      Manage VIP
                    </Link>
                  ) : (
                    !plan.vip && (
                      <Link to="/vip" onClick={() => setOpen(false)} className="text-[12.5px] font-bold text-brand-dark hover:underline">
                        Upgrade
                      </Link>
                    )
                  )}
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="btn-outline press h-9 flex-1 text-[13px]"
                >
                  Edit profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void signOut()
                    setOpen(false)
                  }}
                  className="btn-outline press h-9 flex-1 text-[13px]"
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-soft shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
                  <Owl mood="laptop" size={50} motion="pop" eager className="mt-2 max-w-none" />
                </span>
                <div className="min-w-0">
                  <div className="text-[16px] font-bold tracking-[-0.01em] text-ink">Welcome to Arena.vie</div>
                  <p className="mt-0.5 text-[12.5px] leading-[1.35] text-muted">Sign in to run code and sync your progress.</p>
                </div>
              </div>
              <SignInPanel compact />
            </>
          )}
        </div>
      )}
    </div>
  )
}
