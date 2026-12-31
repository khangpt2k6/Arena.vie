import { useAuth } from '../lib/auth'
import { openSignIn } from '../lib/signIn'
import { isSupabaseConfigured } from '../lib/supabase'

/** For a guest who has just got a result: where it is kept and how to take it along. Nothing for anybody signed in. */
export function GuestLine({ className = '' }: { className?: string }) {
  const { session } = useAuth()
  if (!isSupabaseConfigured || session) return null
  return (
    <p className={`text-[12.5px] text-muted ${className}`}>
      Your result is kept in this browser.{' '}
      <button
        type="button"
        onClick={() => openSignIn('Sign in to keep your progress')}
        className="font-semibold text-brand-dark underline underline-offset-2 hover:text-ink"
      >
        Sign in
      </button>{' '}
      to have it on every device.
    </p>
  )
}
