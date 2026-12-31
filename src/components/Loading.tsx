import { useLocation } from 'react-router-dom'
import { Owl } from './Owl'

// What the build wrote into #root for this URL (scripts/prerender.ts), read
// while this module loads, which is before React clears it.
const browser = typeof document !== 'undefined'
const written = browser ? (document.getElementById('root')?.innerHTML ?? '') : ''
const writtenFor = browser ? window.location.pathname : ''

/** The wait for a chunk. On a first visit it keeps the page's own text up; after that it is the owl. */
export function Loading({ className = 'grid h-[60vh] place-items-center' }: { className?: string }) {
  const { pathname } = useLocation()
  if (written && pathname === writtenFor) return <div className="h-full overflow-y-auto" dangerouslySetInnerHTML={{ __html: written }} />
  return (
    <div className={className}>
      <Owl mood="coffee" size={96} motion="bob" eager alt="Loading" />
    </div>
  )
}
