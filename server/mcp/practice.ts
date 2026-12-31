/**
 * The rest of the site for an assistant that is asked about it: what there is
 * to practise, and how a company interviews. Both answer in text, with a link
 * to where it is done.
 */
import type { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { SITE } from '../../src/card/wire'
import { COMPANY_TAGS } from '../../src/data/companyTags'
import { LOOPS, loopOf } from '../../src/data/loops'
import type { CompanyLoop, LoopRound } from '../../src/data/loops/types'
import { lengthText } from '../../src/lib/loops/length'
import { getCard, problems } from '../../src/problems/cards'
import { allCategories, allDifficulties } from '../../src/problems/shared'
import { isRarelyAsked } from '../../src/problems/tiers'
import { CATEGORY_LABEL } from '../../src/problems/types'
import type { Category, CompanyTag, Difficulty, ProblemCard } from '../../src/problems/types'
import { READ_ONLY, say } from './say'

const USUAL_LIMIT = 6

const EVIDENCE: Record<CompanyLoop['evidence'], string> = {
  strong: 'It is well documented: the company says so itself, or several intern reports agree.',
  some: 'It rests on one or two intern reports.',
  thin: 'There is little to go on: it is put together from full time reports and question lists.',
}

const linkTo = (slug: string): string => `${SITE}/problem/${slug}`
const plain = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const list = (names: string[]): string => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const monthOf = (checked: string): string => new Date(`${checked}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** The company somebody means, from what they typed. */
export function companyCalled(typed: string): CompanyTag | null {
  const wanted = plain(typed).replaceAll(' ', '')
  if (!wanted) return null
  const names = Object.values(COMPANY_TAGS).map(({ id, name }) => ({ id, keys: [plain(name).replaceAll(' ', ''), id] }))
  return (names.find(({ keys }) => keys.includes(wanted)) ?? names.find(({ keys }) => keys.some((key) => wanted.length > 3 && (key.startsWith(wanted) || wanted.startsWith(key)))))?.id ?? null
}

/** How well a problem fits the words, 0 when one of them is nowhere in it. */
function fit(card: ProblemCard, words: string[]): number {
  const places: [string, number][] = [
    [plain(card.title), 6],
    [plain(card.topics.join(' ')), 4],
    [plain(CATEGORY_LABEL[card.category]), 3],
    [plain(card.summary), 2],
    [plain(`${card.oopFocus.join(' ')} ${card.levels.map(({ title }) => title).join(' ')}`), 1],
  ]
  // Somebody who types a title means that problem, and next to it the ones with those words in theirs.
  const [title, typed] = [places[0][0], words.join(' ')]
  let sum = !typed ? 0 : title === typed ? 8 : ` ${title} `.includes(` ${typed} `) ? 4 : 0
  for (const word of words) {
    // So that "graphs" finds a graph.
    const stem = word.length > 3 ? word.replace(/s$/, '') : word
    const best = Math.max(0, ...places.map(([text, worth]) => (` ${text}`.includes(` ${stem}`) ? worth : 0)))
    if (!best) return 0
    sum += best
  }
  return sum
}

interface Wanted {
  about?: string
  company?: CompanyTag
  track?: Category
  difficulty?: Difficulty
  minutes?: number
}

/** The best fits first, and among equals the ones interns get asked. */
export function findProblems({ about = '', company, track, difficulty, minutes }: Wanted): ProblemCard[] {
  const words = plain(about).split(' ').filter(Boolean)
  return problems
    .filter((card) => (!company || card.companies?.includes(company)) && (!track || card.category === track) && (!difficulty || card.difficulty === difficulty) && (!minutes || card.budgetMinutes <= minutes))
    .map((card) => ({ card, worth: fit(card, words) - (isRarelyAsked(card) ? 0.5 : 0) }))
    .filter(({ worth }) => !words.length || worth > 0)
    .sort((a, b) => b.worth - a.worth)
    .map(({ card }) => card)
}

function problemText({ slug, title, difficulty, category, budgetMinutes, summary, companies = [] }: ProblemCard): string {
  const close = companies.length ? ` Close to what ${list(companies.slice(0, 4).map((company) => COMPANY_TAGS[company].name))} ask${companies.length === 1 ? 's' : ''}.` : ''
  const own = category === 'ai' ? `\nWith the person's own agent in it: ${linkTo(slug)}?agent=own shows a code for join_round.` : ''
  return `${title} (${CATEGORY_LABEL[category]}, ${difficulty}, ${budgetMinutes} min).${close}\n${summary}\n${linkTo(slug)}${own}`
}

function roundText({ name, minutes, times, what, basis, practice, ask, queue }: LoopRound, index: number): string {
  const cards = practice.flatMap((slug) => getCard(slug) ?? [])
  return [
    `${index + 1}. ${name} (${lengthText({ minutes, times }).toLowerCase()}). ${what}`,
    `   Based on: ${basis}`,
    ...(ask ? [`   Asked in it: ${ask.join(' ')}`] : []),
    ...cards.slice(0, 3).map(({ slug, title }) => `   Practise: ${title}, ${linkTo(slug)}`),
    ...(queue ? [`   Practise judging an AI's change: ${SITE}/queue, or daily_pull_request here`] : []),
  ].join('\n')
}

function loopText(loop: CompanyLoop): string {
  const { name } = COMPANY_TAGS[loop.company]
  return [
    `How ${name} interviews (${loop.role}). ${loop.gist}`,
    `${EVIDENCE[loop.evidence]} Last checked in ${monthOf(loop.checked)}.`,
    ...loop.rounds.map(roundText),
    `The whole loop as a rehearsal, round after round on a clock: ${SITE}/loop/${loop.company}`,
    `Sources:\n${loop.sources.map(({ label, url }) => `- ${label}: ${url}`).join('\n')}`,
    `Put together from public reports, so somebody's own loop can differ. Arena.vie is not affiliated with ${name}.`,
  ].join('\n\n')
}

export function addPracticeTools(server: McpServer): void {
  server.registerTool(
    'find_problems',
    {
      title: 'Find practice problems',
      description:
        'Finds interview problems on Arena.vie by topic, company, kind of round, difficulty and length. Each one opens in the browser, with a clock and hidden tests.',
      inputSchema: z.object({
        about: z.string().max(100).optional().describe('A topic, a data structure or a thing to build, in a few words: sliding window, rate limiter'),
        company: z.string().max(60).optional().describe('Only ones close to what this company asks'),
        track: z.enum(allCategories).optional().describe(`Kind of round. ${allCategories.map((id) => `${id}: ${CATEGORY_LABEL[id]}`).join('. ')}`),
        difficulty: z.enum(allDifficulties as [Difficulty, ...Difficulty[]]).optional(),
        minutes: z.number().min(5).max(600).optional().describe('Only ones meant to take this long or less'),
        limit: z.number().int().min(1).max(20).optional().describe(`How many to return, ${USUAL_LIMIT} if left out`),
      }),
      annotations: READ_ONLY,
    },
    ({ company: typed, limit = USUAL_LIMIT, ...wanted }) => {
      const company = typed === undefined ? undefined : companyCalled(typed)
      if (company === null) return say(`No problem on Arena.vie is tagged with "${typed}". It has these companies: ${list(LOOPS.map((loop) => COMPANY_TAGS[loop.company].name))}.`)
      const found = findProblems({ ...wanted, company })
      if (!found.length) return say(`Nothing fits all of that. Leave something out, or look through all of them at ${SITE}/problems`)
      const count = found.length > limit ? `The ${limit} closest of ${found.length} that fit` : found.length === 1 ? 'One fits' : `${found.length} fit`
      return say([`${count}.`, ...found.slice(0, limit).map(problemText)].join('\n\n'))
    },
  )

  server.registerTool(
    'company_interview',
    {
      title: 'How a company interviews',
      description:
        'Tells how a company interviews software engineering interns: the rounds in order, how long each is, what happens in it, who says so, and problems on Arena.vie to practise for each. From public candidate reports and the companies\' own pages, with the sources and how much there is to go on.',
      inputSchema: z.object({ company: z.string().max(60).describe('The name of the company') }),
      annotations: READ_ONLY,
    },
    ({ company: typed }) => {
      const company = companyCalled(typed)
      const loop = company && loopOf(company)
      return say(loop ? loopText(loop) : `Arena.vie has not looked into "${typed}". It has the interviews of ${list(LOOPS.map((one) => COMPANY_TAGS[one.company].name))}.`)
    },
  )
}
