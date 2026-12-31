import { useLocation } from 'react-router-dom'
import { Owl } from '../Owl'
import { owlAway, setOwlOpen, useOwlOpen } from './owl'

/**
 * The Ask Owl launcher for where the corner is taken: the site header under
 * xl, and the bar of a round, whose own controls run down to the corner.
 */
export function AskOwl({ className = '' }: { className?: string }) {
  const { pathname } = useLocation()
  const open = useOwlOpen()
  if (owlAway(pathname)) return null
  return (
    <button
      type="button"
      onClick={() => setOwlOpen(!open)}
      aria-label="Ask Owl, the interview prep agent"
      aria-haspopup="dialog"
      aria-expanded={open}
      title="Ask Owl"
      className={`btn-icon press shrink-0 ${className}`}
    >
      <Owl mood="idea" size={26} motion="none" eager className="max-w-none" />
    </button>
  )
}
