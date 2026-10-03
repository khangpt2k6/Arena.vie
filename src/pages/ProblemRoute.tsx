import { Suspense, lazy } from 'react'
import { useParams } from 'react-router-dom'
import { getProblem } from '../problems'
import { ProblemPage } from './ProblemPage'

const CodebasePage = lazy(() =>
  import('../components/codebase/CodebasePage').then((module) => ({ default: module.CodebasePage })),
)

const ReviewPage = lazy(() =>
  import('../components/review/ReviewPage').then((module) => ({ default: module.ReviewPage })),
)

const SystemDesignPage = lazy(() =>
  import('../components/design/SystemDesignPage').then((module) => ({ default: module.SystemDesignPage })),
)

const QuizPage = lazy(() =>
  import('../components/quiz/QuizPage').then((module) => ({ default: module.QuizPage })),
)

/**
 * `/problem/:slug`. A sandbox problem, a codebase task or a debugging round, is
 * a folder with a terminal rather than one file, so it gets its own page, and
 * so does a pull request review, which has nothing to run at all, and an
 * output quiz, which is a snippet to read and an answer to type, and a system
 * design round, which is requirements, written stages and a whiteboard. Every other
 * problem keeps the usual one.
 *
 * Keyed by slug so moving between two codebase problems starts from a clean
 * page instead of carrying one problem's open tabs into the next.
 */
export function ProblemRoute() {
  const { slug = '' } = useParams()
  const problem = getProblem(slug)
  if (problem?.review) {
    return (
      <Suspense fallback={null}>
        <ReviewPage key={slug} problem={problem} />
      </Suspense>
    )
  }
  if (problem?.systemDesign) {
    return (
      <Suspense fallback={null}>
        <SystemDesignPage key={slug} problem={problem} />
      </Suspense>
    )
  }
  if (problem?.quiz) {
    return (
      <Suspense fallback={null}>
        <QuizPage key={slug} problem={problem} />
      </Suspense>
    )
  }
  if (problem?.workspace) {
    return (
      <Suspense fallback={null}>
        <CodebasePage key={slug} problem={problem} />
      </Suspense>
    )
  }
  return <ProblemPage />
}
