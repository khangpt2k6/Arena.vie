import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { closeSignIn, useSignInDialog } from '../lib/signIn'
import { Modal } from './ui/Modal'
import { SignInPanel } from './SignInPanel'

/**
 * The one sign in form that opens over a page. Mounted once, in AppShell, and
 * opened from anywhere with openSignIn (lib/signIn.ts).
 */
export function SignInDialog() {
  const { open, reason } = useSignInDialog()
  const { session } = useAuth()
  const { pathname } = useLocation()

  // A session is all it was for. The Terms and Privacy links in it lead to a page.
  useEffect(closeSignIn, [session, pathname])

  if (!open || session) return null

  return (
    <Modal labelledBy="sign-in-title" onClose={closeSignIn} className="max-w-sm">
      <div className="relative p-6">
        <h2 id="sign-in-title" className="mb-4 pr-10 text-[17px] font-bold tracking-[-0.01em]">
          {reason}
        </h2>
        <SignInPanel compact />
        <button
          type="button"
          onClick={closeSignIn}
          className="btn-icon press absolute top-4 right-4 border-transparent bg-transparent"
          aria-label="Close"
        >
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </Modal>
  )
}
