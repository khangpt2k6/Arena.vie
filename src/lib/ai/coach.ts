/**
 * Ask Owl, the study chat on every page of the app.
 *
 * It rides the same pipe as the assistant in AI rounds (`streamAssist`, the
 * `ai-assist` function or the solver's own key) with `kind: 'coach'`, so the
 * server builds the instructions and the function never becomes a general
 * purpose proxy. What changes is what is shared: the problem on screen, the
 * solver's draft for it, and the catalog, so recommendations link to problems
 * that exist.
 */
import { problems, getCard, loadProblem } from '../../problems/catalog'
import type { Problem, ProblemCard } from '../../problems/types'
import { getDraft, getPreferredLanguage, getProgress } from '../storage'
import type { AssistRequest } from './assistant'

/** A statement is HTML. The model reads it better as text. */
function plain(html: string): string {
  return html
    .replace(/<(br|\/p|\/li|\/h\d|\/pre|\/tr)>/gi, '\n')
    .replace(/<li>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

let catalog: string | null = null

/** One line per problem: slug, title, difficulty, group, companies. Built once. */
function catalogText(): string {
  if (catalog === null) {
    catalog = problems
      .map((problem) => {
        const companies = problem.companies?.length ? ` | ${problem.companies.join(', ')}` : ''
        return `${problem.slug} | ${problem.title} | ${problem.difficulty} | ${problem.category}${companies}`
      })
      .join('\n')
  }
  return catalog
}

/**
 * What the problem page shows right now: the description and the levels the
 * solver has unlocked, never the ones still hidden, plus their latest draft.
 */
function problemText(problem: Problem): string {
  const cleared = getProgress(problem.slug)?.levelsCleared ?? 0
  const open = problem.levels.slice(0, Math.max(1, cleared + 1))
  const levels = open
    .map((level) => `Level ${level.level}: ${level.title}\n${plain(level.statement)}`)
    .join('\n\n')
  return [
    `${problem.title} (${problem.difficulty}, ${problem.category}, about ${problem.budgetMinutes} minutes)`,
    problem.summary,
    plain(problem.description),
    levels,
    problem.levels.length > open.length
      ? `${problem.levels.length - open.length} more level(s) unlock after these pass. Not shown.`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export interface CoachScope {
  /** The localStorage key the conversation is kept under. */
  key: string
  /** Shown in the panel header. */
  label: string
  problem?: ProblemCard
}

/** The chat belongs to the problem on screen, or to the general thread anywhere else. */
export function coachScope(pathname: string): CoachScope {
  const match = /^\/problem\/([^/]+)/.exec(pathname)
  const problem = match ? getCard(decodeURIComponent(match[1])) : undefined
  if (problem) return { key: `coach:${problem.slug}`, label: problem.title, problem }
  return { key: 'coach:general', label: 'General' }
}

/** The request for one turn. `messages` ends with the solver's newest message. */
export async function coachRequest(scope: CoachScope, messages: AssistRequest['messages']): Promise<AssistRequest> {
  const files: Record<string, string> = { 'catalog.txt': catalogText() }
  if (scope.problem) {
    files['problem.txt'] = problemText(await loadProblem(scope.problem.slug))
    const language = getPreferredLanguage()
    const draft = getDraft(scope.problem.slug, language)
    if (draft?.trim()) files[`my-code.${language === 'javascript' ? 'js' : 'py'}`] = draft.slice(0, 20_000)
  }
  return {
    kind: 'coach',
    problem: scope.problem ? `Problem page: ${scope.problem.title}` : 'Problem list and the rest of the site',
    files,
    messages,
  }
}
