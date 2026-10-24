import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Owl } from './Owl'

/**
 * Catches a crash in one page so it does not unmount the whole app.
 *
 * Without this, any render error left only the page ground behind. The navbar
 * sits outside it, so there is always a way out; `resetKey` clears the error
 * when the route changes.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; resetKey?: string },
  { error: Error | null; key?: string }
> {
  state: { error: Error | null; key?: string } = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  static getDerivedStateFromProps(
    props: { resetKey?: string },
    state: { error: Error | null; key?: string },
  ) {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid h-full place-items-center px-4 py-16">
        <div className="card animate-pop-in flex max-w-sm flex-col items-center gap-3 px-8 py-7 text-center shadow-card">
          <Owl mood="sad" size={104} motion="slump" eager />
          <p className="text-base font-bold text-ink">Something broke</p>
          <button type="button" onClick={() => window.location.reload()} className="btn-brand press">
            Reload
          </button>
        </div>
      </div>
    )
  }
}
