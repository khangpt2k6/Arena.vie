import { lazy, use } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { MERGED_INTO, getCard, loadProblem } from '../problems/catalog'
import { PROBLEM_PAGE } from '../lib/problemPages'
import { isFreeProblem } from '../lib/access'
import { usePlan } from '../lib/plan'
import { PlanLoading, VipWall } from '../components/vip/Vip'
import { EmptyState } from '../components/ui/EmptyState'

const ProblemPage = lazy(() => PROBLEM_PAGE.code().then((module) => ({ default: module.ProblemPage })))
const CodebasePage = lazy(() => PROBLEM_PAGE.workspace().then((module) => ({ default: module.CodebasePage })))
const ReviewPage = lazy(() => PROBLEM_PAGE.review().then((module) => ({ default: module.ReviewPage })))
const SystemDesignPage = lazy(() => PROBLEM_PAGE.design().then((module) => ({ default: module.SystemDesignPage })))
const QuizPage = lazy(() => PROBLEM_PAGE.quiz().then((module) => ({ default: module.QuizPage })))

function Opened({ slug }: { slug: string }) {
  const problem = use(loadProblem(slug))
  if (problem.review) return <ReviewPage key={slug} problem={problem} />
  if (problem.systemDesign) return <SystemDesignPage key={slug} problem={problem} />
  if (problem.quiz) return <QuizPage key={slug} problem={problem} />
  if (problem.workspace) return <CodebasePage key={slug} problem={problem} />
  return <ProblemPage problem={problem} />
}

export function ProblemRoute() {
  const { slug = '' } = useParams()
  const card = getCard(slug)
  const plan = usePlan()
  if (!card) {
    if (MERGED_INTO[slug]) return <Navigate to={`/problem/${MERGED_INTO[slug]}`} replace />
    return (
      <div className="grid h-full place-items-center px-4">
        <EmptyState
          title="Problem not found"
          heading="h1"
          action={
            <Link to="/problems" className="btn-brand press">
              Back to problems
            </Link>
          }
        />
      </div>
    )
  }
  // A free problem never waits on the plan; a locked one does, so a VIP
  // reader does not see the wall flash up before their plan arrives.
  if (!isFreeProblem(card) && !plan.vip) {
    if (plan.status === 'loading') return <PlanLoading />
    return <VipWall key={slug} title={`${card.title} is a VIP problem`} />
  }
  void PROBLEM_PAGE[card.kind]()
  return (
    <Opened slug={slug} />
  )
}
