import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { enabledProviders, sendMagicLink, signInWithProvider } from '../lib/auth'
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

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#F25022" d="M1 1h6.6v6.6H1z" />
      <path fill="#7FBA00" d="M8.4 1H15v6.6H8.4z" />
      <path fill="#00A4EF" d="M1 8.4h6.6V15H1z" />
      <path fill="#FFB900" d="M8.4 8.4H15V15H8.4z" />
    </svg>
  )
}

function DiscordMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#5865F2" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </svg>
  )
}

function GitLabMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#FC6D26" d="m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z" />
    </svg>
  )
}

function LinkedInMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
      <rect width="16" height="16" rx="2.5" fill="#0A66C2" />
      <path fill="#fff" d="M3.6 6.2h1.9V12H3.6zM4.55 3.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM6.8 6.2h1.8v.8c.3-.5 1-.95 2-.95 1.9 0 2.3 1.2 2.3 2.8V12H11V9.2c0-.7 0-1.55-.95-1.55-.95 0-1.1.74-1.1 1.5V12H6.8z" />
    </svg>
  )
}

/** Every provider the panel knows how to draw, in the order they are offered. */
const ALL_PROVIDERS: { id: OAuthProvider; label: string; Mark: ComponentType }[] = [
  { id: 'google', label: 'Continue with Google', Mark: GoogleMark },
  { id: 'github', label: 'Continue with GitHub', Mark: GitHubMark },
  { id: 'azure', label: 'Continue with Microsoft', Mark: MicrosoftMark },
  { id: 'linkedin_oidc', label: 'Continue with LinkedIn', Mark: LinkedInMark },
  { id: 'discord', label: 'Continue with Discord', Mark: DiscordMark },
  { id: 'gitlab', label: 'Continue with GitLab', Mark: GitLabMark },
]

/** The providers switched on in the Supabase project. Empty until the settings arrive. */
function useProviders() {
  const [on, setOn] = useState<ReadonlySet<string>>(() => new Set())
  useEffect(() => {
    let live = true
    void enabledProviders().then((names) => {
      if (live) setOn(names)
    })
    return () => {
      live = false
    }
  }, [])
  return ALL_PROVIDERS.filter((provider) => on.has(provider.id))
}

export function SignInPanel({ compact = false }: { compact?: boolean }) {
  const PROVIDERS = useProviders()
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
