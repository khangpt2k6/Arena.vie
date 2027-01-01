import { COMPANY_TAGS } from '../data/companyTags'
import { getCard } from '../problems/catalog'
import type { CompanyTag } from '../problems/types'

/** What a page is called in the tab, in search results and in a link preview. */
export interface PageMeta {
  title: string
  description: string
  /** The picture in a link preview, 1200 by 630. The landing page's when left out. */
  image?: string
}

/** The pages anyone can open. scripts/prerender.ts writes a file for each, so a new public route goes here. */
export const PUBLIC_PAGES: Readonly<Record<string, PageMeta>> = {
  '/problems': {
    title: 'Interview coding problems by company and topic | Arena.vie',
    description: 'Real interview formats with a clock, hidden tests and written solutions. Python runs in your browser.',
  },
  '/queue': {
    title: 'Would you merge this? AI pull requests | Arena.vie',
    description: 'One AI pull request at a time. Its tests pass, and more than half hide a bug. Merge it or send it back, then watch the proof run.',
    image: '/og/queue.png',
  },
  '/loops': {
    title: 'Software engineer interview loops, round by round | Arena.vie',
    description: 'What 27 companies ask an intern, in which order and for how long, with sources. Practice a round or run the whole loop on the clock.',
  },
  '/agents': {
    title: 'Practice interviews with your own AI agent | Arena.vie',
    description: 'Claude Code, Codex or Cursor joins an interview round over MCP. You judge every edit and hidden tests say who was right. Local models work too.',
    image: '/og/agents.png',
  },
  '/replay/sample': {
    title: 'An AI coding round, reviewed | Arena.vie',
    description: 'Nine answers to an AI agent, each one checked by running the tests both ways. See which merge let the bug in.',
    image: '/og/review.png',
  },
  '/interview': {
    title: 'Free mock interview rooms | Arena.vie',
    description: 'A shared editor, video call and problem picker for two. Send a link and start, no account needed to join.',
  },
  '/roadmap': {
    title: 'Interview prep roadmap | Arena.vie',
    description: 'Every problem in reading order, grouped by topic, easiest first.',
  },
  '/leaderboard': { title: 'Leaderboard | Arena.vie', description: 'Weekly XP from problems solved.' },
  '/companies': {
    title: 'Interview formats by company | Arena.vie',
    description: 'What candidates report about each company loop, and the problems that follow it.',
  },
  '/vip': { title: 'VIP | Arena.vie', description: 'What the free plan and VIP open.' },
  '/guide': {
    title: 'How rounds are scored | Arena.vie',
    description: 'What an interviewer writes down, and how a round here is scored.',
  },
  '/privacy': { title: 'Privacy | Arena.vie', description: 'What Arena.vie stores and where.' },
  '/terms': { title: 'Terms | Arena.vie', description: 'Terms of use for Arena.vie.' },
}

/** Pages with nothing for a search engine: somebody's own work, or a room. The first that fits wins. */
const OWN_PAGES: readonly (readonly [RegExp, string])[] = [
  [/^\/progress$/, 'Your progress'],
  [/^\/replay\//, 'Round review'],
  [/^\/interview\/history/, 'Past interviews'],
  [/^\/interview\/join\//, 'Join an interview'],
  [/^\/interview\//, 'Interview room'],
  [/^\/admin$/, 'Admin'],
  [/^\/signed-in$/, 'Back to the app'],
]

/** The tab title for an address inside the app. */
export function titleFor(pathname: string): string {
  const path = pathname.replace(/\/$/, '')
  const slug = /^\/problem\/([^/]+)$/.exec(path)?.[1]
  const card = slug ? getCard(slug) : undefined
  if (card) return `${card.title} (${card.difficulty}) | Arena.vie`
  const company = COMPANY_TAGS[/^\/loop\/([^/]+)$/.exec(path)?.[1] as CompanyTag]
  if (company) return `${company.name} interview loop, round by round | Arena.vie`
  const own = OWN_PAGES.find(([pattern]) => pattern.test(path))?.[1]
  return PUBLIC_PAGES[path]?.title ?? (own ? `${own} | Arena.vie` : 'Arena.vie')
}
