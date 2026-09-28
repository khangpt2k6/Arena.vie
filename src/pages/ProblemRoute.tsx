import { Suspense, lazy } from 'react'
import { useParams } from 'react-router-dom'
import { getProblem } from '../problems'
import { ProblemPage } from './ProblemPage'

const CodebasePage = lazy(() =>
  import('../components/codebase/CodebasePage').then((module) => ({ default: module.CodebasePage })),
)

/**
 * `/problem/:slug`. A sandbox problem, a codebase task or a debugging round, is
 * a folder with a terminal rather than one file, so it gets its own page; every
 * other problem keeps the usual one.
 *
 * Keyed by slug so moving between two codebase problems starts from a clean
 * page instead of carrying one problem's open tabs into the next.
 */
export function ProblemRoute() {
  const { slug = '' } = useParams()
  const problem = getProblem(slug)
  if (problem?.workspace) {
    return (
      <Suspense fallback={null}>
        <CodebasePage key={slug} problem={problem} />
      </Suspense>
    )
  }
  return <ProblemPage />
}
