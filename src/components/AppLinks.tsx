import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { finishSignIn } from '../lib/auth'
import { desktop, pathIn } from '../lib/desktop'

/** In the desktop app: follows the links that open it, `arena-vie://open/problem/...` and the way back from a sign in. */
export function AppLinks() {
  const navigate = useNavigate()
  useEffect(
    () =>
      desktop?.onLink((link) => {
        const path = pathIn(link)
        if (!path) return
        if (path.startsWith('/signed-in?')) void finishSignIn(new URLSearchParams(path.slice(path.indexOf('?'))).get('code') ?? '')
        else navigate(path)
      }),
    [navigate],
  )
  return null
}
