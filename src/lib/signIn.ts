import { useSyncExternalStore } from 'react'

/**
 * Whether the sign in dialog is up, and what the account is for.
 *
 * Practice needs no account, so no page holds the form in its own place. A
 * button that does need one asks for it here, and the dialog opens over
 * whatever the visitor was doing. SignInDialog.tsx draws it.
 */
interface SignInDialogState {
  open: boolean
  /** The dialog's heading. */
  reason: string
}

const CLOSED: SignInDialogState = { open: false, reason: 'Sign in' }

let state = CLOSED
const listeners = new Set<() => void>()

function set(next: SignInDialogState): void {
  state = next
  for (const listener of listeners) listener()
}

function read(): SignInDialogState {
  return state
}

function listen(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function openSignIn(reason = CLOSED.reason): void {
  set({ open: true, reason })
}

export function closeSignIn(): void {
  if (state.open) set(CLOSED)
}

export function useSignInDialog(): SignInDialogState {
  return useSyncExternalStore(listen, read, read)
}
