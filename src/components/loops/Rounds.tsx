import { Link } from 'react-router-dom'
import type { CompanyLoop, LoopRound } from '../../data/loops/types'
import { lengthText } from '../../lib/loops/length'
import type { ProblemProgress, ProblemStatus } from '../../lib/storage'
import { getCard } from '../../problems/catalog'
import { DifficultyBadge } from '../badges'
import { KINDS } from './kinds'

const STATUS: Record<ProblemStatus, string> = { solved: 'Solved', attempted: 'Tried', todo: 'New' }

/** A problem to practice a round with. The lamp is lit when it is solved, half lit when it was tried. */
export function PracticeRow({ slug, progress }: { slug: string; progress: ProblemProgress | undefined }) {
  const problem = getCard(slug)
  if (!problem) return null
  const status = progress?.status ?? 'todo'
  return (
    <li>
      <Link
        to={`/problem/${slug}`}
        className="group flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 outline-none transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-brand"
      >
        <i className="loop-status" data-status={status} aria-hidden="true" />
        <span className="min-w-0 flex-1 text-[14.5px] font-semibold text-ink group-hover:text-brand-dark">
          {problem.title}
          <span className="sr-only">, {STATUS[status]}</span>
        </span>
        <span className="shrink-0 max-sm:hidden">
          <DifficultyBadge value={problem.difficulty} />
        </span>
        <span className="w-14 shrink-0 text-right text-[13px] tabular-nums text-muted">{problem.budgetMinutes} min</span>
      </Link>
    </li>
  )
}

function Round({ round, number, progress }: { round: LoopRound; number: number; progress: Record<string, ProblemProgress> }) {
  const { icon, label } = KINDS[round.kind]
  return (
    <section
      id={`round-${number}`}
      aria-labelledby={`round-${number}-name`}
      className="grid scroll-mt-24 gap-x-10 gap-y-4 border-t border-line py-7 first:border-t-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <div>
        <p className="flex items-center gap-2 text-[13px] font-semibold text-muted">
          <span className="text-brand">{icon}</span>
          {round.minutes === undefined ? label : `${label}, ${lengthText(round)}`}
        </p>
        <h2 id={`round-${number}-name`} className="mt-1.5 font-display text-[19px] leading-7 font-semibold tracking-[-0.03em] text-balance text-ink">
          {number}. {round.name}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-6 text-ink-soft">{round.what}</p>
        <p className="mt-2.5 max-w-[60ch] text-[13px] leading-5 text-muted">{round.basis}</p>
      </div>
      {round.ask ? (
        <ul className="flex flex-col gap-2 self-start">
          {round.ask.map((question) => (
            <li key={question} className="w-fit max-w-full rounded-[4px_16px_16px_16px] bg-surface px-4 py-2.5 text-[14.5px] leading-6 text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
              {question}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="-mx-3 self-start lg:mx-0">
          {round.practice.map((slug) => (
            <PracticeRow key={slug} slug={slug} progress={progress[slug]} />
          ))}
          {round.queue && (
            <li>
              <Link
                to="/queue"
                className="group flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 outline-none transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-brand"
              >
                <i className="loop-status" data-status="queue" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-[14.5px] font-semibold text-ink group-hover:text-brand-dark">The merge queue</span>
                <span className="shrink-0 text-[13px] text-muted">Judge an AI's pull requests</span>
              </Link>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

export function Rounds({ loop, progress }: { loop: CompanyLoop; progress: Record<string, ProblemProgress> }) {
  return (
    <div className="mt-6">
      {loop.rounds.map((round, index) => (
        <Round key={round.name} round={round} number={index + 1} progress={progress} />
      ))}
    </div>
  )
}
