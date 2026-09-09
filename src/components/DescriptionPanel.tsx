import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import { codeBlock, handleCodeCopy, highlightCodeBlocks, highlightPython } from '../lib/highlight'
import type { Problem, TestCase } from '../problems/types'
import { hasVisual } from '../visuals'
import { CategoryBadge, DifficultyBadge } from './badges'
import { ClassMapDiagram } from './ClassMapDiagram'
import { ExampleBlock, exampleFor } from './ExampleBlock'
import { VisualizePanel } from './VisualizePanel'
import { DescriptionIcon, HintIcon, RoadmapIcon, SolutionIcon, VisualizeIcon } from './icons'

type Tab = 'statement' | 'levels' | 'visual' | 'hints' | 'editorial'

const TAB_LABEL: Record<Tab, string> = {
  statement: 'Description',
  levels: 'Roadmap',
  visual: 'Visualize',
  hints: 'Hints',
  editorial: 'Solution',
}

const TAB_ICON: Record<Tab, ComponentType<{ className?: string }>> = {
  statement: DescriptionIcon,
  levels: RoadmapIcon,
  visual: VisualizeIcon,
  hints: HintIcon,
  editorial: SolutionIcon,
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M6 8V6a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 16 9.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-6A1.5 1.5 0 0 1 5.5 8H6Zm2 0h4V6a2 2 0 1 0-4 0v2Z" />
    </svg>
  )
}

export function DescriptionPanel({
  problem,
  tests,
  levelsCleared,
  activeLevel,
}: {
  problem: Problem
  /** Empty until the suite lands, so every example renders conditionally. */
  tests: TestCase[]
  levelsCleared: number
  activeLevel: number
}) {
  const [tab, setTab] = useState<Tab>('statement')
  const [revealed, setRevealed] = useState(0)
  const [editorialShown, setEditorialShown] = useState(false)

  // Authored HTML is static per problem, so colour it once rather than per render.
  const description = useMemo(() => highlightCodeBlocks(problem.description), [problem])
  const editorial = useMemo(() => highlightCodeBlocks(problem.editorial), [problem])
  const reference = useMemo(
    () => (problem.reference.python ? codeBlock(highlightPython(problem.reference.python)) : ''),
    [problem],
  )
  const statements = useMemo(
    () =>
      new Map(
        problem.levels.map((level) => [level.level, highlightCodeBlocks(level.statement)]),
      ),
    [problem],
  )

  // Only ever the Python starter: it is the one language every problem ships,
  // and all this is read for is which method names a level band introduces.
  const starter = problem.starter.python ?? ''
  const tiered = problem.levels.length > 1
  const flatExample = useMemo(() => tests.find((test) => test.sample && !test.perf), [tests])
  const unlocked = problem.levels.filter((level) => level.level <= activeLevel)
  const locked = problem.levels.filter((level) => level.level > activeLevel)
  const visual = hasVisual(problem.slug)
  const tabs = (Object.keys(TAB_LABEL) as Tab[]).filter((key) => {
    if (key === 'levels') return tiered
    if (key === 'visual') return visual
    return true
  })

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3">
        {tabs.map((key) => {
          const Icon = TAB_ICON[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`tab press flex items-center gap-1.5 ${tab === key ? 'tab-active' : ''}`}
            >
              <Icon />
              {TAB_LABEL[key]}
            </button>
          )
        })}

        {tiered && (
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
                    : level.level === activeLevel
                      ? 'bg-brand-soft text-brand-dark ring-1 ring-brand-ring'
                      : 'bg-surface-alt text-muted'
                }`}
              >
                {level.level}
              </span>
            ))}
          </button>
        )}
      </div>

      <div
        key={tab}
        onClick={(event) => handleCodeCopy(event.target)}
        className="animate-fade-up min-h-0 flex-1 overflow-y-auto px-6 py-5"
      >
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
              dangerouslySetInnerHTML={{ __html: description }}
            />

            {/* A single stage problem has one example, and it belongs with the
                one statement. A tiered one gets one per level instead, so the
                example never demonstrates a method the reader cannot see. */}
            {!tiered && flatExample && (
              <ExampleBlock sample={flatExample} starter={starter} level={1} />
            )}

            {tiered &&
              unlocked.map((level) => {
                const done = level.level <= levelsCleared
                const current = level.level === activeLevel
                return (
                  <section
                    key={level.level}
                    className={`animate-fade-up mt-5 rounded-xl border ${
                      current ? 'border-brand-ring bg-brand-soft/30' : 'border-line'
                    }`}
                  >
                    <header className="flex items-center gap-2 border-b border-line/70 px-4 py-2.5">
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold ${
                          done ? 'bg-easy text-white' : 'bg-brand text-white'
                        }`}
                      >
                        {level.level}
                      </span>
                      <span className="text-sm font-semibold text-ink">{level.title}</span>
                      {done ? (
                        <span className="animate-pop-in text-xs text-easy">cleared</span>
                      ) : (
                        <span className="text-xs text-brand-dark">working on this</span>
                      )}
                    </header>
                    <div className="px-4 pb-4">
                      <div
                        className="prose-problem"
                        dangerouslySetInnerHTML={{ __html: statements.get(level.level) ?? '' }}
                      />
                      {exampleFor(tests, level.level) && (
                        <ExampleBlock
                          sample={exampleFor(tests, level.level)!}
                          starter={starter}
                          level={level.level}
                        />
                      )}
                    </div>
                  </section>
                )
              })}

            {tiered && locked.length > 0 && (
              <div className="mt-5 rounded-xl border border-dashed border-line px-4 py-4 text-center">
                <div className="flex items-center justify-center gap-2 text-muted">
                  <LockIcon />
                  <span className="text-[13px]">
                    {locked.length === 1
                      ? '1 more level is locked'
                      : `${locked.length} more levels are locked`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Clear level {activeLevel} and the next set of requirements appears here.
                </p>
              </div>
            )}
          </>
        )}

        {tab === 'levels' && (
          <div className="stagger space-y-3">
            <p className="text-[13px] text-muted">
              Levels stack. You only see the requirements for the level you are on, and the next one
              unlocks when every test up to here passes.
            </p>
            {problem.levels.map((level) => {
              const done = level.level <= levelsCleared
              const current = level.level === activeLevel
              const hidden = level.level > activeLevel
              return (
                <div
                  key={level.level}
                  className={`rounded-lg border px-4 py-3 transition-colors duration-300 ${
                    done
                      ? 'border-easy/40 bg-easy/5'
                      : current
                        ? 'border-brand-ring bg-brand-soft/30'
                        : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold transition-colors duration-300 ${
                        done
                          ? 'bg-easy text-white'
                          : current
                            ? 'bg-brand text-white'
                            : 'bg-surface-alt text-muted'
                      }`}
                    >
                      {level.level}
                    </span>
                    <span className={`text-sm font-medium ${hidden ? 'text-muted' : 'text-ink'}`}>
                      {level.title}
                    </span>
                    {done && <span className="animate-pop-in text-xs text-easy">cleared</span>}
                    {hidden && (
                      <span className="ml-auto text-muted">
                        <LockIcon />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-muted">{level.goal}</p>
                  {!hidden && (
                    <p className="mt-2 text-[13px] leading-6 text-ink-soft">{level.description}</p>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {tab === 'visual' && <VisualizePanel problem={problem} />}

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
            <div className="animate-fade-up">
              {problem.classMap && <ClassMapDiagram map={problem.classMap} />}
              <div
                className="prose-problem"
                dangerouslySetInnerHTML={{ __html: editorial }}
              />
              {reference && (
                <div className="prose-problem">
                  <h3>The full reference implementation</h3>
                  <p className="text-[13px] text-muted">
                    This is the exact source the judge runs to produce every expected output.
                  </p>
                  <div dangerouslySetInnerHTML={{ __html: reference }} />
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-line px-5 py-8 text-center">
              <p className="text-sm text-ink-soft">
                The solution walks through how to split the classes and where the traps are. It
                covers every level, including ones you have not unlocked.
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
