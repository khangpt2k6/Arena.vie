import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { track } from './analytics'

/*
 * Page views come from PostHog itself. This adds the one thing a URL cannot
 * say on its own: which track a problem belongs to, so "which rounds do people
 * practise" is a breakdown on one event rather than a lookup table kept in
 * the dashboard.
 */
export function useRouteAnalytics(): void {
  const { pathname } = useLocation()
  useEffect(() => {
    const match = /^\/problem\/([^/]+)/.exec(pathname)
    if (!match) return
    // Imported here rather than at the top, so this hook, which runs from the
    // entry, never pulls the registry into the landing page's first load. On a
    // problem page the chunk is already in, so this resolves at once.
    const slug = decodeURIComponent(match[1])
    void import('../problems/catalog').then(({ getCard }) => {
      const problem = getCard(slug)
      if (!problem) return
      track('problem_opened', {
        slug: problem.slug,
        category: problem.category,
        difficulty: problem.difficulty,
      })
    })
  }, [pathname])
}
