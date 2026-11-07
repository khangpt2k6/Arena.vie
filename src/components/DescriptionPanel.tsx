import { useId, useMemo, useState } from 'react'
import type { LanguageId } from '../lib/runtime/types'
import { CompanyTagChip } from './companies/CompanyTagMark'
import { useVip } from '../lib/access'
import { codeBlock, escapeHtml, handleCodeCopy, highlightCodeBlocks, highlightPython } from '../lib/highlight'
import type { Problem, TestCase } from '../problems/types'
import { examplesFor, withExamples } from '../problems/leetcode'
import { FORMAT_LABEL, FORMAT_NOTE, stdinExamplesFor } from '../problems/formats'
import { hasVisual } from '../visuals'
import { STRETCH_NOTE, pacingFor, showsPacing, stretchLevels } from '../lib/pacing'
import { CategoryBadge, DifficultyBadge } from './badges'
import { ClassMapDiagram } from './ClassMapDiagram'
import { ExampleBlock, exampleFor } from './ExampleBlock'
import { VisualizePanel } from './VisualizePanel'
import { PanelTabs, panelId, tabId } from './PanelTabs'
import type { PanelTab } from './PanelTabs'
import { SpoilerGate } from './SpoilerGate'
import { Sparkle } from './brand/Sparkle'
import { DescriptionIcon, HintIcon, RoadmapIcon, SolutionIcon, VisualizeIcon } from './icons'
import { Owl } from './Owl'
import { levelNoun } from '../lib/levelNoun'

type Tab = 'statement' | 'levels' | 'visual' | 'hints' | 'editorial'

const TABS: PanelTab<Tab>[] = [
  { key: 'statement', label: 'Description', icon: DescriptionIcon },
  { key: 'levels', label: 'Roadmap', icon: RoadmapIcon },
  { key: 'visual', label: 'Visualize', icon: VisualizeIcon },
  { key: 'hints', label: 'Hints', icon: HintIcon },
  { key: 'editorial', label: 'Solution', icon: SolutionIcon },
]

export function LockIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden>
      <path d="M6 8V6a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 16 9.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-6A1.5 1.5 0 0 1 5.5 8H6Zm2 0h4V6a2 2 0 1 0-4 0v2Z" />
    </svg>
  )
}

function CheckGlyph({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type NodeState = 'done' | 'current' | 'locked'

/** A level's marker: brand filled and ticked once cleared, ringed while open, grey and locked ahead. */
export function LevelNode({ n, state, size = 'md' }: { n: number; state: NodeState; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-6 w-6 text-[11px]' : 'h-8 w-8 text-[13px]'
  if (state === 'done') {
    return (
      <span className={`animate-pop-in grid shrink-0 place-items-center rounded-full bg-brand text-on-brand shadow-[0_2px_8px_-2px_var(--color-brand)] ${box}`}>
        <CheckGlyph className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </span>
    )
  }
  if (state === 'current') {
    return (
      <span className={`grid shrink-0 place-items-center rounded-full border-2 border-brand bg-surface font-bold text-ink shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_16%,transparent)] ${box}`}>
        {n}
      </span>
    )
  }
  return (
    <span className={`grid shrink-0 place-items-center rounded-full border border-line bg-surface-alt text-muted ${box}`}>
      <LockIcon className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
    </span>
  )
}

/** Marks a level the interview usually only discusses. */
export function StretchBadge() {
  return (
    <span
      title={STRETCH_NOTE}
      className="inline-flex shrink-0 items-center rounded-full bg-accent-2/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-accent-2 ring-1 ring-inset ring-accent-2/30"
    >
      Stretch
    </span>
  )
}

/** The suggested time for one level. */
function MinutesTag({ minutes }: { minutes: number }) {
  return (
    <span
      className="shrink-0 text-[11px] font-semibold normal-case tracking-normal tabular-nums text-muted"
      title="Suggested time for this level"
    >
      ~{minutes} min
    </span>
  )
}

/** How to split the budget, so the last minutes are not spent typing. */
function PacingNote({ problem }: { problem: Problem }) {
  const steps = pacingFor(problem.budgetMinutes)
  const stretch = stretchLevels(problem)
  const noun = levelNoun(problem.category)
  return (
    <section className="mt-5 rounded-xl px-4 py-3 ring-1 ring-inset ring-line">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
        Pacing for a {problem.budgetMinutes} minute round
      </h2>
      <ol className="mt-2 flex flex-wrap gap-1.5">
        {steps.map((step) => (
          <li key={step.label} className="chip py-0.5 text-[11px]">
            {step.label} <span className="font-bold text-ink">{step.minutes}</span>
          </li>
        ))}
      </ol>
      {stretch.length > 0 && (
        <p className="mt-2 text-[12px] leading-5 text-muted">
          {stretch.length === 1 ? noun : `${noun}s`} {stretch.map((level) => level.level).join(' and ')}{' '}
          {stretch.length === 1 ? 'is' : 'are'} stretch and not in this budget. Talk{' '}
          {stretch.length === 1 ? 'it' : 'them'} through in the follow-ups, or code{' '}
          {stretch.length === 1 ? 'it' : 'them'} afterwards for extra practice.
        </p>
      )}
    </section>
  )
}

/**
 * Whether a single stage problem keeps its task in its one level's statement.
 * The level cards only render for a tiered problem, so without this check
 * that statement would never be shown.
 */
function singleStatement(problem: Problem): boolean {
  return problem.levels.length === 1 && problem.levels[0].statement.trim() !== ''
}

export function DescriptionPanel({
  problem,
  tests,
  levelsCleared,
  activeLevel,
  language = 'python',
}: {
  problem: Problem
  /** The editor's language, which decides which reference the Solution tab shows. */
  language?: LanguageId
  /** Empty until the suite lands, so every example renders conditionally. */
  tests: TestCase[]
  levelsCleared: number
  activeLevel: number
}) {
  const [tab, setTab] = useState<Tab>('statement')
  const [revealed, setRevealed] = useState(0)
  const [editorialShown, setEditorialShown] = useState(false)
  const ids = useId()
  // Which companies ask it, and the report it came from, are VIP.
  const vip = useVip()

  // A HackerRank file in Python reads its examples as stdin and stdout.
  const stdin = language === 'python' && problem.format === 'hackerrank'
  // Authored HTML is static per problem, so colour it once rather than per render.
  const description = useMemo(() => {
    const html = highlightCodeBlocks(problem.description)
    // A single stage LeetCode format problem keeps its examples in the
    // description, unless its one level has a statement: they go at its mark.
    const spec = problem.leetcode
    if (!spec || problem.levels.length > 1 || singleStatement(problem)) return html
    return withExamples(html, stdin ? stdinExamplesFor(spec, tests) : examplesFor(spec, tests, 1))
  }, [problem, stdin, tests])
  const editorial = useMemo(() => highlightCodeBlocks(problem.editorial), [problem])
  const reference = useMemo(() => {
    // The reference in the editor's language, else whichever one the problem
    // ships, Python first. A JavaScript-only problem has no Python to fall to.
    const shown = problem.reference[language] !== undefined
      ? language
      : problem.reference.python !== undefined
        ? 'python'
        : (Object.keys(problem.reference) as (keyof typeof problem.reference)[])[0]
    const source = shown ? problem.reference[shown] ?? '' : ''
    if (!source) return ''
    return codeBlock(shown === 'python' ? highlightPython(source) : escapeHtml(source))
  }, [language, problem])
  const statements = useMemo(
    () =>
      new Map(
        problem.levels.map((level) => {
          const html = highlightCodeBlocks(level.statement)
          // LeetCode format: the examples are the level's visible cases, laid
          // out the way LeetCode prints them, at the statement's own mark.
          const spec = problem.leetcode
          if (!spec) return [level.level, html]
          const examples = stdin
            ? stdinExamplesFor(spec, tests.filter((test) => test.level === level.level))
            : examplesFor(spec, tests, level.level)
          return [level.level, withExamples(html, examples)]
        }),
      ),
    [problem, stdin, tests],
  )

  // The Python starter whenever there is one: the traced calls in a sample
  // come from the Python reference, so its method names are the ones to match.
  // A JavaScript-only problem has no trace, and its example shows raw input.
  const starter = problem.starter.python ?? problem.starter[language] ?? ''
  const tiered = problem.levels.length > 1
  const flatExample = useMemo(() => tests.find((test) => test.sample && !test.perf), [tests])
  const unlocked = problem.levels.filter((level) => level.level <= activeLevel)
  const locked = problem.levels.filter((level) => level.level > activeLevel)
  const visual = hasVisual(problem.slug)
  const tabs = TABS.filter(({ key }) => {
    if (key === 'levels') return tiered
    if (key === 'visual') return visual
    return true
  })

  const stateOf = (level: number): NodeState =>
    level <= levelsCleared ? 'done' : level === activeLevel ? 'current' : 'locked'

  return (
    <div className="@container flex h-full flex-col bg-surface">
      <PanelTabs
        tabs={tabs}
        value={tab}
        onChange={setTab}
        label="Problem"
        idBase={ids}
        trailing={
          tiered && (
            <button
              type="button"
              onClick={() => setTab('levels')}
              title={`${levelsCleared}/${problem.levels.length} cleared`}
              aria-label={`${levelsCleared} of ${problem.levels.length} levels cleared`}
              className="press hidden h-8 items-center gap-1 rounded-full px-2 hover:bg-surface-alt @[600px]:flex"
            >
              {problem.levels.map((level) => {
                const state = stateOf(level.level)
                return (
                  <span
                    key={level.level}
                    className={`grid h-[18px] min-w-[18px] place-items-center rounded-md px-1 text-[10px] font-bold tabular-nums transition-colors duration-500 ${
                      state === 'done'
                        ? 'bg-brand text-on-brand'
                        : state === 'current'
                          ? 'bg-brand-soft text-ink ring-1 ring-brand-ring'
                          : 'bg-surface-alt text-muted ring-1 ring-inset ring-line'
                    }`}
                  >
                    {level.level}
                  </span>
                )
              })}
            </button>
          )
        }
      />

      <div
        key={tab}
        id={panelId(ids, tab)}
        role="tabpanel"
        aria-labelledby={tabId(ids, tab)}
        onClick={(event) => handleCodeCopy(event.target)}
        className="animate-fade-up min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-8 sm:px-6"
      >
        {tab === 'statement' && (
          <>
            <h1 className="text-[22px] font-extrabold leading-8 tracking-[-0.02em] text-ink">
              {problem.title}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="mr-1.5">
                <DifficultyBadge value={problem.difficulty} />
              </span>
              <CategoryBadge value={problem.category} />
              {vip && (problem.companies ?? []).map((id) => (
                <CompanyTagChip key={id} id={id} />
              ))}
              {problem.topics.map((topic) => (
                <span key={topic} className="chip py-0.5 text-[11px] font-medium">
                  {topic}
                </span>
              ))}
            </div>

            {/* The statements were written for LeetCode's class Solution. A pad or
                HackerRank file defines the functions at the top level instead. */}
            {language === 'python' && problem.format && problem.format !== 'leetcode' && (
              <p className="mt-4 rounded-xl bg-brand-soft/40 px-3 py-2 text-[12.5px] leading-5 text-ink-soft ring-1 ring-inset ring-brand-ring/50">
                <span className="font-semibold text-ink">{FORMAT_LABEL[problem.format]} format.</span>{' '}
                {FORMAT_NOTE[problem.format]}
                {problem.leetcode?.levels[0].kind === 'function' &&
                  (problem.format === 'coderpad' && problem.padClass
                    ? ` Implement the methods in the provided ${problem.padClass} class.`
                    : ' Write each function at the top level of the file; where the statement says class Solution, that is the LeetCode version.')}
              </p>
            )}

            {description.trim() && (
              <div
                className="prose-problem mt-5"
                dangerouslySetInnerHTML={{ __html: description }}
              />
            )}

            {/* A single stage problem whose one level has a statement shows
                it here, with no level card around it: it is the task. */}
            {singleStatement(problem) && (
              <div
                className="prose-problem mt-5"
                dangerouslySetInnerHTML={{ __html: statements.get(problem.levels[0].level) ?? '' }}
              />
            )}

            {/* A single-stage problem has one example, and it belongs with the
                one statement. A tiered one gets one per level instead, so the
                example never demonstrates a method the reader cannot see. */}
            {!tiered && flatExample && !problem.leetcode && (
              <ExampleBlock sample={flatExample} starter={starter} level={1} />
            )}

            {tiered &&
              unlocked.map((level) => {
                const state = stateOf(level.level)
                const current = state === 'current'
                return (
                  <section
                    key={level.level}
                    className={`animate-fade-up mt-6 rounded-2xl border ${
                      current
                        ? 'border-brand-ring/80 bg-brand-soft/25 shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_7%,transparent)]'
                        : 'border-line'
                    }`}
                  >
                    <header className="flex items-center gap-3 px-4 pt-3.5 pb-1">
                      <LevelNode n={level.level} state={state} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                          {levelNoun(problem.category)} {level.level}
                          {level.minutes !== undefined && <MinutesTag minutes={level.minutes} />}
                          {level.stretch && <StretchBadge />}
                        </div>
                        <h3 className="truncate text-[15px] font-bold leading-5 text-ink">{level.title}</h3>
                      </div>
                      <span
                        className={`chip ml-auto shrink-0 py-0.5 text-[11px] ${
                          current ? 'bg-brand text-on-brand' : 'bg-surface-alt text-ink-soft'
                        }`}
                      >
                        {current ? 'Current' : 'Cleared'}
                      </span>
                    </header>
                    <div className="px-4 pb-4">
                      {level.stretch && (
                        <p className="mt-1 mb-2 text-[12px] leading-5 text-muted">{STRETCH_NOTE}</p>
                      )}
                      <div
                        className="prose-problem"
                        dangerouslySetInnerHTML={{ __html: statements.get(level.level) ?? '' }}
                      />
                      {!problem.leetcode && exampleFor(tests, level.level) && (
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
              <div className="mt-6 space-y-1.5">
                {locked.map((level) => (
                  <div
                    key={level.level}
                    className="flex items-center gap-3 rounded-xl bg-surface-alt/70 px-4 py-2.5 ring-1 ring-inset ring-line"
                  >
                    <LevelNode n={level.level} state="locked" size="sm" />
                    <span className="text-[13px] font-semibold text-muted">{levelNoun(problem.category)} {level.level}</span>
                    {level.stretch && <StretchBadge />}
                    {level.minutes !== undefined && <MinutesTag minutes={level.minutes} />}
                    <span className="ml-auto text-[11px] font-medium text-muted">
                      Clear level {activeLevel}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* The statement is what a reader came for, so the extras sit
                under it, folded: what the problem trains and where it came
                from. */}
            {showsPacing(problem) && <PacingNote problem={problem} />}

            <div className="mt-8 space-y-2">
              {vip && problem.source && (
                <details className="group rounded-xl bg-surface-alt/60 px-4 py-2.5 ring-1 ring-inset ring-line">
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-ink-soft hover:text-ink">
                    Where this comes from
                  </summary>
                  <div className="prose-problem mt-2 text-[13px]" dangerouslySetInnerHTML={{ __html: problem.source }} />
                </details>
              )}
              {problem.oopFocus.length > 0 && (
                <details className="group rounded-xl bg-surface-alt/60 px-4 py-2.5 ring-1 ring-inset ring-line">
                  <summary className="flex cursor-pointer items-center gap-1.5 text-[12.5px] font-semibold text-ink-soft hover:text-ink">
                    <Sparkle size={11} still className="text-brand" />
                    What this trains
                  </summary>
                  <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-ink-soft">
                    {problem.oopFocus.map((focus) => (
                      <li key={focus} className="flex gap-2.5">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 rounded-[1px] bg-brand" />
                        {focus}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </>
        )}

        {tab === 'levels' && (
          <>
          {showsPacing(problem) && (
            <div className="mb-5 [&>section]:mt-0">
              <PacingNote problem={problem} />
            </div>
          )}
          <ol className="stagger">
            {problem.levels.map((level, index) => {
              const state = stateOf(level.level)
              const last = index === problem.levels.length - 1
              return (
                <li key={level.level} className="relative flex gap-4 pb-5 last:pb-0">
                  {!last && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-9 bottom-1 left-[15px] w-[2px] rounded-full transition-colors duration-500 ${
                        state === 'done' ? 'bg-brand' : 'bg-line'
                      }`}
                    />
                  )}
                  <LevelNode n={level.level} state={state} />
                  <div
                    className={`min-w-0 flex-1 rounded-2xl px-4 py-3 transition-colors duration-300 ${
                      state === 'current'
                        ? 'bg-brand-soft/30 ring-1 ring-brand-ring/80'
                        : state === 'done'
                          ? 'bg-surface-alt/60 ring-1 ring-inset ring-line'
                          : 'ring-1 ring-inset ring-line'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                        {levelNoun(problem.category)} {level.level}
                      </span>
                      {state === 'current' && (
                        <span className="text-[11px] font-bold text-brand-dark">Now</span>
                      )}
                      {level.stretch && <StretchBadge />}
                      {level.minutes !== undefined && (
                        <span className="ml-auto">
                          <MinutesTag minutes={level.minutes} />
                        </span>
                      )}
                    </div>
                    <div className={`mt-0.5 text-[15px] font-bold ${state === 'locked' ? 'text-ink-soft' : 'text-ink'}`}>
                      {level.title}
                    </div>
                    <p className="mt-0.5 text-[12px] font-medium text-muted">{level.goal}</p>
                    {level.stretch && <p className="mt-1.5 text-[12px] leading-5 text-muted">{STRETCH_NOTE}</p>}
                    {state !== 'locked' && (
                      <p className="mt-2 text-[13px] leading-6 text-ink-soft">{level.description}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
          </>
        )}

        {tab === 'visual' && <VisualizePanel problem={problem} />}

        {tab === 'hints' && (
          <>
            <div className="mb-3 flex items-center gap-3">
              <Owl mood={revealed >= problem.hints.length ? 'idea' : 'thinking'} size={56} eager />
              <p className="text-[13px] font-semibold text-muted">
                {revealed}/{problem.hints.length} open
              </p>
            </div>
            <ol className="stagger space-y-2">
              {problem.hints.map((hint, index) => {
                const open = index < revealed
                const next = index === revealed
                return (
                  <li
                    key={hint}
                    className={`rounded-2xl px-4 py-3 transition-colors ${
                      open ? 'bg-brand-soft/30 ring-1 ring-brand-ring/70' : 'ring-1 ring-inset ring-line'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                          open ? 'bg-brand text-on-brand' : 'bg-surface-alt text-muted'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className={`text-[13px] font-bold ${open || next ? 'text-ink' : 'text-muted'}`}>
                        Hint {index + 1}
                      </span>
                      {!open && next && (
                        <button
                          type="button"
                          onClick={() => setRevealed(index + 1)}
                          className="btn-outline press ml-auto h-8 px-3 text-xs"
                        >
                          Reveal
                        </button>
                      )}
                      {!open && !next && (
                        <span className="ml-auto text-muted" title="Previous one first">
                          <LockIcon />
                        </span>
                      )}
                    </div>
                    {open && (
                      <p className="animate-fade-up mt-2 pl-8 text-[13px] leading-6 text-ink-soft">{hint}</p>
                    )}
                  </li>
                )
              })}
            </ol>
          </>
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
                  <h3>Reference solution</h3>
                  <div dangerouslySetInnerHTML={{ __html: reference }} />
                </div>
              )}
            </div>
          ) : (
            <SpoilerGate onOpen={() => setEditorialShown(true)} />
          ))}
      </div>
    </div>
  )
}
