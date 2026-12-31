import { useMemo, useState } from 'react'
import { highlightPython } from '../../lib/highlight'
import { splitHighlighted } from '../../lib/review'
import { optionsOf, seedOf } from '../../lib/replay/explain'
import type { Question } from '../../lib/replay/explain'
import type { Review } from '../../lib/replay/useReview'
import { Coded } from './Coded'

/** The function being asked about, as it stood when the round ended. */
function Code({ source, from, to, mark }: { source: string; from: number; to: number; mark?: number }) {
  const lines = useMemo(() => splitHighlighted(highlightPython(source)).slice(from - 1, to), [source, from, to])
  return (
    <div className="max-h-[22rem] overflow-auto py-2 font-mono text-[12.5px] leading-[1.65]">
      {lines.map((html, index) => {
        const line = from + index
        return (
          <div key={line} className={`grid grid-cols-[2.8rem_minmax(0,1fr)] ${mark === line ? 'bg-medium/15 shadow-[inset_3px_0_0_var(--color-medium)]' : ''}`}>
            <span className="pr-3 text-right text-muted tabular-nums select-none">{line}</span>
            <code className="pr-3 whitespace-pre-wrap text-ink [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }} />
          </div>
        )
      })}
    </div>
  )
}

function Ask({ question, source, seed, last, onDone }: { question: Question; source: string; seed: number; last: boolean; onDone: (picked: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null)
  const options = useMemo(() => optionsOf(question, seed), [question, seed])
  const right = picked === question.answer
  const slip = question.wrong.find((entry) => entry.text === picked)
  const setup = [question.helpers, question.setup].filter(Boolean).join('\n')
  return (
    <div className="replay-swap overflow-hidden rounded-xl border border-line bg-surface">
      <header className="border-b border-line bg-surface-alt/60 px-3.5 py-2 font-mono text-[12px] font-semibold text-ink">
        {question.path} <span className="font-normal text-muted">{question.name}</span>
      </header>
      <Code source={source} from={question.line} to={question.end} mark={slip?.path === question.path ? slip.line : undefined} />
      <div className="border-t border-line px-4 py-4">
        <p className="text-[14px] font-bold text-ink">What does this give?</p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-surface-alt px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-ink">
          {setup && <code className="block text-ink-soft" dangerouslySetInnerHTML={{ __html: highlightPython(setup) }} />}
          <code className="block font-semibold" dangerouslySetInnerHTML={{ __html: highlightPython(question.ask) }} />
        </pre>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Answers">
          {options.map((option) => {
            const isAnswer = option === question.answer
            const tone =
              picked === null
                ? 'border-line-strong text-ink hover:border-brand hover:bg-brand-soft'
                : isAnswer
                  ? 'border-easy bg-easy/10 text-easy'
                  : option === picked
                    ? 'border-hard bg-hard/[0.07] text-hard'
                    : 'border-line text-muted'
            return (
              <button
                key={option}
                type="button"
                disabled={picked !== null}
                onClick={() => setPicked(option)}
                className={`press max-w-full rounded-lg border px-3.5 py-2 text-left font-mono text-[13px] [overflow-wrap:anywhere] ${tone}`}
              >
                {picked !== null && (isAnswer ? '\u2713 ' : option === picked ? '\u2715 ' : '')}
                {option}
              </button>
            )
          })}
        </div>
        {picked !== null && (
          <div className="replay-swap mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-3" role="status">
            <p className="min-w-0 flex-1 basis-60 text-[13.5px] leading-relaxed text-ink-soft">
              {right ? (
                'Right. That is what the code returns.'
              ) : slip ? (
                <>
                  You would get that if <Coded text={slip.note} />.
                </>
              ) : (
                'The code returns something else.'
              )}
            </p>
            <button type="button" onClick={() => onDone(picked)} className="btn-brand press h-9 px-4">
              {last ? 'Finish' : 'Next'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Three questions on the code the candidate merged. Merging what you cannot
 * explain is the thing interviewers ask about, and running the code answers it.
 */
export function Explain({ review }: { review: Review }) {
  const { questions, at, answers, start, give } = review.quiz
  const { timeline, replay } = review.round
  const taken = answers.length > 0

  // Nothing to ask about, or somebody else's round, where the asking is over.
  if (!taken && (questions?.length === 0 || review.voice === 'they')) return null

  if (taken) {
    const right = answers.filter((entry) => entry.picked === entry.answer).length
    return (
      <section>
        <h2 className="mb-2.5 text-[15px] font-bold text-ink">Explain it back</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {answers.map((entry, index) => {
            const good = entry.picked === entry.answer
            return (
              <li key={index} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 text-[13px]">
                <span className={`font-bold ${good ? 'text-easy' : 'text-hard'}`} aria-label={good ? 'right' : 'wrong'}>
                  {good ? '\u2713' : '\u2715'}
                </span>
                <code className="min-w-0 flex-1 basis-56 truncate font-mono text-[12px] text-ink" title={entry.ask}>
                  {entry.ask}
                </code>
                <span className="font-mono text-[12px] text-ink-soft">
                  {!good && <span className="mr-2 text-muted line-through">{entry.picked}</span>}
                  {entry.answer}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-[12.5px] text-muted">
          {right === answers.length && review.voice === 'you' ? 'You know what you shipped.' : `${right} of ${answers.length} right. It counts toward the score.`}
        </p>
      </section>
    )
  }

  if (at !== null && questions) {
    const question = questions[at]
    return (
      <section>
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold text-ink">Explain it back</h2>
          <span className="text-[12.5px] text-muted tabular-nums">
            {at + 1} of {questions.length}
          </span>
        </div>
        <Ask
          key={at}
          question={question}
          source={timeline.end[question.path] ?? ''}
          seed={seedOf(replay.id) + at}
          last={at === questions.length - 1}
          onDone={give}
        />
      </section>
    )
  }

  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-brand-soft px-5 py-4">
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-[15px] font-bold text-ink">Explain it back</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-soft">{questions ? `${questions.length} short ${questions.length === 1 ? 'question' : 'questions'} on code you merged. Read it and say what it returns.` : 'Writing questions from the code you merged.'}</p>
      </div>
      <button type="button" disabled={!questions} onClick={start} className="btn-brand press h-10 px-5">
        {questions ? 'Start' : 'One moment'}
      </button>
    </section>
  )
}
