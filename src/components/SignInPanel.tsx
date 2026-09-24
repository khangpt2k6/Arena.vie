import { useState } from 'react'
import type { ComponentType } from 'react'
import { sendMagicLink, signInWithProvider } from '../lib/auth'
import type { OAuthProvider } from '../lib/auth'

/**
 * The sign in surface, shared by the account menu and the gate on a problem.
 *
 * OAuth first because it is one click and needs no inbox, with the magic link
 * kept underneath: a solver whose provider is blocked at work still has a way
 * in, and it is the flow that already worked before OAuth existed.
 */

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  )
}

const ALL_PROVIDERS: { id: OAuthProvider; label: string; Mark: ComponentType }[] = [
  { id: 'github', label: 'Continue with GitHub', Mark: GitHubMark },
  { id: 'google', label: 'Continue with Google', Mark: GoogleMark },
]

/**
 * Which providers this deployment actually has turned on, as a comma separated
 * list in VITE_OAUTH_PROVIDERS.
 *
 * A provider has to be enabled on the Supabase project with a client id and
 * secret from the provider itself, and the browser has no way to ask whether
 * that was done. Offering a button for a provider that is off sends the user
 * to a raw `{"error_code":"validation_failed","msg":"Unsupported provider"}`
 * page, so the default is none and a button appears only once the deployment
 * says the provider is ready.
 */
const ENABLED = new Set(
  ((import.meta.env.VITE_OAUTH_PROVIDERS as string | undefined) ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean),
)

const PROVIDERS = ALL_PROVIDERS.filter((provider) => ENABLED.has(provider.id))

export function SignInPanel({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState<OAuthProvider | 'email' | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null)

  const startOAuth = async (provider: OAuthProvider) => {
    if (busy) return
    setBusy(provider)
    setNotice(null)
    const result = await signInWithProvider(provider)
    // A success navigates away, so only a failure ever lands back here.
    if (!result.ok) setNotice(result)
    setBusy(null)
  }

  const submitEmail = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim() || busy) return
    setBusy('email')
    setNotice(await sendMagicLink(email.trim()))
    setBusy(null)
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {PROVIDERS.map(({ id, label, Mark }) => (
        <button
          key={id}
          type="button"
          onClick={() => startOAuth(id)}
          disabled={busy !== null}
          className="btn-outline press h-10 w-full text-[13px] text-ink"
        >
          <Mark />
          {busy === id ? 'Opening' : label}
        </button>
      ))}

      {PROVIDERS.length > 0 && (
        <div className="flex items-center gap-2.5 py-0.5">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[10.5px] font-bold tracking-[0.08em] text-muted">OR</span>
          <span className="h-px flex-1 bg-line" />
        </div>
      )}

      <form onSubmit={submitEmail} className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Email</span>
          <svg
            viewBox="0 0 16 16"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2" y="3.5" width="12" height="9" rx="2" />
            <path d="m2.8 4.5 5.2 4 5.2-4" />
          </svg>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="input pl-9 text-[13px]"
          />
        </label>
        <button
          type="submit"
          disabled={busy !== null || email.trim() === ''}
          className="btn-brand press h-10 shrink-0 px-3.5 text-[13px]"
        >
          {busy === 'email' ? 'Sending' : 'Send link'}
        </button>
      </form>

      {notice && (
        <p
          role="status"
          className={`animate-fade-up flex items-start gap-1.5 text-[12px] font-medium leading-4 ${
            notice.ok ? 'text-easy' : 'text-hard'
          }`}
        >
          <span
            aria-hidden="true"
            className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${notice.ok ? 'bg-easy' : 'bg-hard'}`}
          />
          {notice.message}
        </p>
      )}
    </div>
  )
}
