import { useEffect } from 'react'

/**
 * Names the browser tab after the page, so three open rounds are three
 * different tabs. The name in index.html comes back when the page goes.
 */
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    if (!title) return
    const before = document.title
    document.title = `${title} | Arena.vie`
    return () => {
      document.title = before
    }
  }, [title])
}
