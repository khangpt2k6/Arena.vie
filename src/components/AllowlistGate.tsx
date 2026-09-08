import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, signOut } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { isAllowedEmail } from '../lib/allowlist'
import { SignInPanel } from './SignInPanel'

/**
 * The interview rooms, behind the allowlist.
 *
 * Nothing here is a security boundary. Every check below is repeated in
 * Postgres, where it is enforced against a request rather than against a
 * component tree, and that is the copy that counts. This one exists so a
 * stranger reads one sentence instead of watching a room load and then fail at
 * every write, and so the owner is told which address the app currently holds
 * when the address is the thing that is wrong.
 */
function Wall({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid h-full place-items-center px-4">
      <div className="animate-fade-up w-full max-w-sm rounded-xl border border-line bg-surface p-5 shadow-lg">
        <h1 className="text-sm font-semibold text-ink">{title}</h1>
        <div className="mt-1 text-xs leading-5 text-muted">{children}</div>
      </div>
    </div>
  )
}

export function AllowlistGate({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  if (!isSupabaseConfigured) {
    return (
      <Wall title="Interview rooms are unavailable">
        <p>This build carries no Supabase credentials, so there is nothing to connect to.</p>
        <Link to="/" className="btn-outline press mt-4 px-3 py-1.5 text-xs">
          Back to problems
        </Link>
      </Wall>
    )
  }

  if (!session) {
    return (
      <Wall title="Sign in to continue">
        <p className="mb-3">The interview rooms are private. Sign in with an approved address.</p>
        <SignInPanel compact />
      </Wall>
    )
  }

  const email = session.user.email ?? ''

  if (!isAllowedEmail(email)) {
    return (
      <Wall title="This workspace is private">
        <p>
          {email ? (
            <>
              <span className="font-mono text-ink">{email}</span> is not on the allowlist.
            </>
          ) : (
            'This session carries no verified email address.'
          )}
        </p>
        <p className="mt-2">
          Signing in with a different account is the only way through. Nothing on this page will
          load or save until then.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void signOut()}
            className="btn-brand press px-3 py-1.5 text-xs"
          >
            Sign out
          </button>
          <Link to="/" className="btn-outline press px-3 py-1.5 text-xs">
            Back to problems
          </Link>
        </div>
      </Wall>
    )
  }

  return <>{children}</>
}
