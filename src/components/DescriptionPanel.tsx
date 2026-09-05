import { useState } from 'react'
import type { Problem } from '../problems/types'
import { CategoryBadge, DifficultyBadge } from './badges'

type Tab = 'statement' | 'levels' | 'hints' | 'editorial'

const TAB_LABEL: Record<Tab, string> = {
  statement: 'Description',
  levels: 'Levels',
  hints: 'Hints',
  editorial: 'Solution',
}

export function DescriptionPanel({
  problem,
  levelsCleared,
}: {
  problem: Problem
  levelsCleared: number
}) {
  const [tab, setTab] = useState<Tab>('statement')
  const [revealed, setRevealed] = useState(0)
  const [editorialShown, setEditorialShown] = useState(false)

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3">
        {(Object.keys(TAB_LABEL) as Tab[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`tab press ${tab === key ? 'tab-active' : ''}`}
          >
            {TAB_LABEL[key]}
          </button>
        ))}

        {problem.levels.length > 1 && (
          <button
            type="button"
            onClick={() => setTab('levels')}
            title={`${levelsCleared} of ${problem.levels.length} levels cleared`}
            className="press ml-auto mr-1 flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-surface-alt"
          >
            {problem.levels.map((level) => (
              <span
                key={level.level}
                className={`grid h-4 w-4 place-items-center rounded text-[10px] font-semibold transition-colors duration-500 ${
                  level.level <= levelsCleared
                    ? 'bg-brand text-white'
                    : 'bg-surface-alt text-muted'
                }`}
              >
                {level.level}
              </span>
            ))}
          </button>
        )}
      </div>

      <div key={tab} className="animate-fade-up min-h-0 flex-1 overflow-y-auto px-6 py-5">
        {tab === 'statement' && (
          <>
            <h1 className="text-xl font-semibold tracking-tight text-ink">{problem.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <DifficultyBadge value={problem.difficulty} />
              <CategoryBadge value={problem.category} />
              {problem.topics.map((topic) => (
                <span key={topic} className="chip">
                  {topic}
                </span>
              ))}
            </div>

            <div className="mt-4 rounded-lg border border-line bg-surface-alt px-4 py-3">
              <div className="text-xs font-medium text-muted">What this problem trains</div>
              <ul className="mt-1.5 space-y-1 text-[13px] text-ink-soft">
                {problem.oopFocus.map((focus) => (
                  <li key={focus} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    {focus}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="prose-problem mt-4"
              dangerouslySetInnerHTML={{ __html: problem.description }}
            />
          </>
        )}

        {tab === 'levels' && (
          <div className="stagger space-y-3">
            <p className="text-[13px] text-muted">
              Levels stack. Tests for a later level still exercise everything before it, so work
              top to bottom.
            </p>
            {problem.levels.map((level) => {
              const done = level.level <= levelsCleared
              return (
                <div
                  key={level.level}
                  className={`rounded-lg border px-4 py-3 transition-colors duration-300 ${
                    done ? 'border-easy/40 bg-easy/5' : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold transition-colors duration-300 ${
                        done ? 'bg-easy text-white' : 'bg-surface-alt text-muted'
                      }`}
                    >
                      {level.level}
                    </span>
                    <span className="text-sm font-medium text-ink">{level.title}</span>
                    {done && <span className="animate-pop-in text-xs text-easy">cleared</span>}
                  </div>
                  <p className="mt-1 text-xs font-medium text-muted">{level.goal}</p>
                  <p className="mt-2 text-[13px] leading-6 text-ink-soft">{level.description}</p>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'hints' && (
          <div className="stagger space-y-3">
            <p className="text-[13px] text-muted">
              Open one hint at a time. Give yourself another ten minutes before opening the next.
            </p>
            {problem.hints.map((hint, index) => (
              <div key={hint} className="rounded-lg border border-line px-4 py-3">
                <div className="text-xs font-medium text-muted">Hint {index + 1}</div>
                {index < revealed ? (
                  <p className="animate-fade-up mt-1.5 text-[13px] leading-6 text-ink-soft">
                    {hint}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealed(index + 1)}
                    disabled={index > revealed}
                    className="btn-outline press mt-2 text-xs"
                  >
                    {index > revealed ? 'Open the previous hint first' : 'Reveal this hint'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'editorial' &&
          (editorialShown ? (
            <div
              className="prose-problem animate-fade-up"
              dangerouslySetInnerHTML={{ __html: problem.editorial }}
            />
          ) : (
            <div className="rounded-lg border border-line px-5 py-8 text-center">
              <p className="text-sm text-ink-soft">
                The solution walks through how to split the classes and where the traps are.
              </p>
              <p className="mt-1 text-xs text-muted">
                Reading it early gives up most of the value of the exercise.
              </p>
              <button
                type="button"
                onClick={() => setEditorialShown(true)}
                className="btn-brand press mt-4"
              >
                Show me anyway
              </button>
            </div>
          ))}
      </div>
    </div>
  )
}
