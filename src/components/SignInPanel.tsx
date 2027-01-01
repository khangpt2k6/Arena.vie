import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import {
  enabledProviders,
  sendMagicLink,
  signInWithPassword,
  signInWithProvider,
  signUpWithPassword,
} from '../lib/auth'
import type { OAuthProvider } from '../lib/auth'

/**
 * The sign in surface, shared by the account menu and the gate on a problem.
 *
 * One click providers first: Google across the top, GitHub and LinkedIn
 * under it. Those three always show, so the panel reads the same before the
 * project has them switched on; one that is still off answers with a note
 * instead of sending the user to Supabase's raw "Unsupported provider" page.
 * The rest only appear once switched on.
 *
 * Email and password sit under them and double as account creation. The magic
 * link is the "forgot password" path: it signs in without one, which also
 * covers accounts made from a link or a provider.
 */

const MARK = 'h-[18px] w-[18px] shrink-0'

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className={MARK} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path fill="#FBBC05" d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  )
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" className={MARK} fill="currentColor" aria-hidden="true">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  )
}

function LinkedInMark() {
  return (
    <svg viewBox="0 0 16 16" className={MARK} aria-hidden="true">
      <rect width="16" height="16" rx="2.5" fill="#0A66C2" />
      <path
        fill="#fff"
        d="M3.6 6.2h1.9V12H3.6zM4.55 3.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM6.8 6.2h1.8v.8c.3-.5 1-.95 2-.95 1.9 0 2.3 1.2 2.3 2.8V12H11V9.2c0-.7 0-1.55-.95-1.55-.95 0-1.1.74-1.1 1.5V12H6.8z"
      />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className={MARK} fill="currentColor" aria-hidden="true">
      <path d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.71-.69 3.56-1.7Z" />
    </svg>
  )
}

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 16 16" className={MARK} aria-hidden="true">
      <path fill="#F25022" d="M1 1h6.6v6.6H1z" />
      <path fill="#7FBA00" d="M8.4 1H15v6.6H8.4z" />
      <path fill="#00A4EF" d="M1 8.4h6.6V15H1z" />
      <path fill="#FFB900" d="M8.4 8.4H15V15H8.4z" />
    </svg>
  )
}

function DiscordMark() {
  return (
    <svg viewBox="0 0 24 24" className={MARK} aria-hidden="true">
      <path fill="#5865F2" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </svg>
  )
}

function GitLabMark() {
  return (
    <svg viewBox="0 0 24 24" className={MARK} aria-hidden="true">
      <path fill="#FC6D26" d="m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z" />
    </svg>
  )
}

interface ProviderInfo {
  id: OAuthProvider
  name: string
  Mark: ComponentType
  /** Shown even while the project has it switched off. */
  featured?: boolean
}

/** Every provider the panel knows how to draw, in the order they are offered. */
const ALL_PROVIDERS: ProviderInfo[] = [
  { id: 'google', name: 'Google', Mark: GoogleMark, featured: true },
  { id: 'github', name: 'GitHub', Mark: GitHubMark, featured: true },
  { id: 'linkedin_oidc', name: 'LinkedIn', Mark: LinkedInMark, featured: true },
  { id: 'apple', name: 'Apple', Mark: AppleMark },
  { id: 'azure', name: 'Microsoft', Mark: MicrosoftMark },
  { id: 'discord', name: 'Discord', Mark: DiscordMark },
  { id: 'gitlab', name: 'GitLab', Mark: GitLabMark },
]

/**
 * Which providers to draw, and which of them the project has switched on.
 * `on` is null until the settings arrive.
 */
function useProviders() {
  const [on, setOn] = useState<ReadonlySet<string> | null>(null)
  useEffect(() => {
    let live = true
    void enabledProviders().then((names) => {
      if (live) setOn(names)
    })
    return () => {
      live = false
    }
  }, [])
  return {
    on,
    shown: ALL_PROVIDERS.filter((provider) => provider.featured || on?.has(provider.id)),
  }
}

const FIELD_ICON = 'pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted'

const PROVIDER_BUTTON =
  'btn-outline press h-11 w-full gap-2.5 text-[13.5px] font-semibold text-ink hover:-translate-y-px hover:shadow-card'

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      {!open && <path d="m2.5 13.5 11-11" />}
    </svg>
  )
}

type Mode = 'sign-in' | 'sign-up'

export function SignInPanel({ compact = false }: { compact?: boolean }) {
  const { on, shown } = useProviders()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [busy, setBusy] = useState<OAuthProvider | 'password' | 'link' | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null)

  const signingUp = mode === 'sign-up'
  const [first, ...rest] = shown

  const switchMode = () => {
    setMode(signingUp ? 'sign-in' : 'sign-up')
    setNotice(null)
  }

  const startOAuth = async ({ id, name }: ProviderInfo) => {
    if (busy) return
    // Before the settings arrive, try anyway: a provider that is on works, and
    // one that is off fails the same way it would have.
    if (on && !on.has(id)) {
      setNotice({ ok: false, message: `${name} sign in is not switched on yet. Use email for now.` })
      return
    }
    setBusy(id)
    setNotice(null)
    const result = await signInWithProvider(id)
    // A success navigates away. In the desktop app it goes on in the browser, and says so here.
    if (result.message) setNotice(result)
    setBusy(null)
  }

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy('password')
    setNotice(null)
    const run = signingUp ? signUpWithPassword : signInWithPassword
    const result = await run(email.trim(), password)
    // A session closes the menu through onAuthStateChange, so only a message
    // worth reading is shown.
    if (result.message) setNotice(result)
    setBusy(null)
  }

  const emailLink = async () => {
    if (busy) return
    if (!email.trim()) {
      setNotice({ ok: false, message: 'Type your email first, then ask for the link.' })
      return
    }
    setBusy('link')
    setNotice(await sendMagicLink(email.trim()))
    setBusy(null)
  }

  const providerButton = (provider: ProviderInfo, label: string) => (
    <button
      key={provider.id}
      type="button"
      onClick={() => startOAuth(provider)}
      disabled={busy !== null}
      className={PROVIDER_BUTTON}
    >
      <provider.Mark />
      {busy === provider.id ? 'Opening' : label}
    </button>
  )

  return (
    <div className={compact ? 'space-y-3' : 'space-y-3.5'}>
      {first && (
        <div className="space-y-2">
          {providerButton(first, `Continue with ${first.name}`)}
          {rest.length > 0 && (
            <div className="grid grid-cols-2 gap-2">{rest.map((provider) => providerButton(provider, provider.name))}</div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11px] font-semibold text-muted">or with email</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submitPassword} className="space-y-2">
        <label className="relative block">
          <span className="sr-only">Email</span>
          <svg
            viewBox="0 0 16 16"
            className={FIELD_ICON}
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
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="input pl-9 text-[13px]"
          />
        </label>

        <label className="relative block">
          <span className="sr-only">Password</span>
          <svg
            viewBox="0 0 16 16"
            className={FIELD_ICON}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="7" width="10" height="7" rx="1.8" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          <input
            type={reveal ? 'text' : 'password'}
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            required
            minLength={signingUp ? 6 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={signingUp ? 'Pick a password (6+ characters)' : 'Password'}
            className="input pl-9 pr-10 text-[13px]"
          />
          <button
            type="button"
            onClick={() => setReveal((value) => !value)}
            aria-label={reveal ? 'Hide password' : 'Show password'}
            aria-pressed={reveal}
            className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-alt hover:text-ink"
          >
            <EyeIcon open={reveal} />
          </button>
        </label>

        {/* Never greyed out for empty fields: the browser's own required check
            says what is missing, and a dead grey button reads as broken. */}
        <button type="submit" disabled={busy !== null} className="btn-brand press h-11 w-full text-[13.5px]">
          {busy === 'password'
            ? signingUp
              ? 'Creating account'
              : 'Signing in'
            : signingUp
              ? 'Create account'
              : 'Sign in'}
        </button>
      </form>

      <div className="flex items-center justify-between text-[12px] font-semibold">
        <button
          type="button"
          onClick={emailLink}
          disabled={busy !== null}
          className="text-muted transition-colors hover:text-ink disabled:opacity-60"
        >
          {busy === 'link' ? 'Sending link' : signingUp ? 'Email me a link instead' : 'Forgot password?'}
        </button>
        <button type="button" onClick={switchMode} className="text-brand transition-colors hover:text-brand-dark">
          {signingUp ? 'Have an account? Sign in' : 'Create account'}
        </button>
      </div>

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

      <p className="text-center text-[11px] leading-4 text-muted">
        By continuing you agree to the{' '}
        <Link to="/terms" className="font-semibold text-ink-soft hover:text-brand hover:underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="font-semibold text-ink-soft hover:text-brand hover:underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  )
}
