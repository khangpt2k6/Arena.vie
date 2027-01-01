import { Link, useLocation } from 'react-router-dom'
import { Owl } from '../components/Owl'

/**
 * `/signed-in`: the last step of a sign in that started in the desktop app. The
 * code in the address is of use to that app alone, so it is passed on as it is.
 */
export function SignedInPage() {
  const { search, hash } = useLocation()
  const params = new URLSearchParams(search)
  const code = params.get('code')
  const problem = params.get('error_description') ?? new URLSearchParams(hash.slice(1)).get('error_description')
  return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div className="flex max-w-sm flex-col items-center gap-4">
        <Owl />
        {code ? (
          <>
            <h1 className="font-display text-[22px] font-semibold tracking-[-0.04em] text-ink">One more click.</h1>
            <p className="text-[14px] text-muted">Your browser asks before it opens the app. You can close this tab after that.</p>
            <a href={`arena-vie://signed-in?code=${encodeURIComponent(code)}`} className="btn-brand press h-11 px-6">
              Go back to the app
            </a>
          </>
        ) : (
          <>
            <h1 className="font-display text-[22px] font-semibold tracking-[-0.04em] text-ink">That did not work.</h1>
            <p className="text-[14px] text-muted">{problem ?? 'This page finishes a sign in that starts in the desktop app.'}</p>
            <Link to="/problems" className="btn-outline press h-11 px-6">
              To the problems
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
