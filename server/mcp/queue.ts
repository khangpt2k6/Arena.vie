/**
 * The merge queue inside somebody's chat. An app that shows cards gets the
 * site's own pull request to press Merge or Send back on; everywhere else the
 * same pull request is text, and the call is said in words.
 */
import type { CallToolResult, McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { CARD_URI, PULL_REQUEST_KEY, SITE } from '../../src/card/wire'
import type { Dealt } from '../../src/card/wire'
import { answerOf } from '../../src/card/story'
import { culpritLine, scoreCall } from '../../src/lib/queue/call'
import type { Call } from '../../src/lib/queue/call'
import { BEGAN, dailyFor, dayNumber, longDate, withoutDailies } from '../../src/lib/queue/daily'
import { START } from '../../src/lib/queue/rating'
import { fullDiff } from '../../src/lib/review'
import { ALL_DIFFS } from '../../src/problems/diffs/all'
import { THEME_LABELS } from '../../src/problems/diffs/types'
import type { DiffPuzzle, DiffTheme } from '../../src/problems/diffs/types'
import { READ_ONLY, say } from './say'

const THEMES = Object.keys(THEME_LABELS) as [DiffTheme, ...DiffTheme[]]
/** The next one is drawn from this many of those closest to the rating asked for. */
const CLOSEST = 6
const DAY_MS = 86_400_000

const isoDay = (at: number): string => new Date(at).toISOString().slice(0, 10)

/** The change as a person reads it in a terminal, with the line numbers to answer by. */
function diffText({ path, before, after }: DiffPuzzle): string {
  const rows = fullDiff(before.trimEnd(), after.trimEnd())
  const wide = String(after.split('\n').length).length
  return [
    `${path}, with the line numbers of the new version:`,
    ...rows.flatMap((row) => {
      if (row.kind === 'gap') return []
      const number = row.kind === '-' ? '' : String(row.newLine)
      return `${number.padStart(wide)} ${row.kind} ${row.text}`.trimEnd()
    }),
  ].join('\n')
}

/** Everything somebody needs to make the call, and nothing that makes it for them. */
export function pullRequestText(puzzle: DiffPuzzle, day?: string): string {
  const { id, title, ask, claim, context, tests } = puzzle
  const checks = tests.text.match(/^\s*(async )?def test_/gm)?.length ?? 0
  return [
    `Pull request "${title}", id ${id}${day ? `, the one of ${longDate(day)}` : ''}. Apps that show cards have it on the screen now, with a Merge and a Send back button, and the person answers there. In any other app they need to read all of what follows, and answer in words for judge_pull_request.`,
    `The ask: ${ask}`,
    `Rook, the agent that wrote the change, says: ${claim}`,
    diffText(puzzle),
    ...(context ? [`${context.path}, not changed:\n${context.text.trimEnd()}`] : []),
    `The ${checks} tests that came with it pass. They pass on the ones with a bug too.`,
    'Merge it, or send it back and name the line that is wrong? Some of them are fine as they are. The answer comes from judge_pull_request, once the person has made up their mind.',
  ].join('\n\n')
}

function resultText(puzzle: DiffPuzzle, call: Call): string {
  const score = scoreCall(puzzle, call)
  const at = culpritLine(puzzle)
  const word =
    score === 1 ? 'That is the right call.'
    : score > 0 ? `Sending it back is right, but ${call.line === undefined ? 'no line was named' : `not for line ${call.line}`}. It goes wrong on line ${at}.`
    : call.verdict === 'merge' ? 'That is the wrong call. It ships a bug.'
    : 'That is the wrong call. There is nothing wrong with it.'
  return `${word}\n\n${answerOf(puzzle)}\n\nAnother one: next_pull_request. The whole queue, with a rating: ${SITE}/queue`
}

/** What a tool result carries for the card. */
const deal = (dealt: Dealt): CallToolResult => ({ ...say(pullRequestText(dealt.puzzle, dealt.day)), _meta: { [PULL_REQUEST_KEY]: dealt } })

/** One nobody in this chat has seen, about as hard as asked for. Not a daily of this week: this would give it away. */
export function another(seen: readonly string[], rating: number, theme: DiffTheme | undefined, today: string, roll = Math.random): DiffPuzzle | null {
  const near = withoutDailies(ALL_DIFFS, today)
    .filter((puzzle) => !seen.includes(puzzle.id) && (!theme || puzzle.theme === theme))
    .sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating))
    .slice(0, CLOSEST)
  return near[Math.floor(roll() * near.length)] ?? null
}

export function addQueueTools(server: McpServer, card: string, now: () => number = Date.now): void {
  const shown = { ui: { resourceUri: CARD_URI } }

  server.registerResource(
    'pull-request',
    CARD_URI,
    { title: 'Pull request', description: 'One pull request to merge or to send back.', mimeType: 'text/html;profile=mcp-app' },
    () => ({
      contents: [
        {
          uri: CARD_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: card,
          _meta: {
            ui: {
              prefersBorder: false,
              availableDisplayModes: ['inline', 'fullscreen'],
              // The site's display face, and the type Claude brings along for its own look.
              csp: { resourceDomains: [SITE, 'https://assets.claude.ai'] },
            },
            'openai/ui': { availableDisplayModes: ['inline', 'fullscreen'] },
          },
        },
      ],
    }),
  )

  server.registerTool(
    'daily_pull_request',
    {
      title: 'Pull request of the day',
      description:
        'Shows today\'s pull request from the Arena.vie merge queue: a small change written by an AI agent, which the person reads and then merges or sends back. It is practice in catching the bugs that agents ship, and everybody gets the same one on the same day.',
      inputSchema: z.object({ date: z.string().max(10).optional().describe('The date where the person is, like 2026-12-31. Without one it is the date in UTC') }),
      annotations: READ_ONLY,
      // Claude and ChatGPT can open this one from a list of apps, with no arguments and no chat before it.
      _meta: { ...shown, 'openai/ui': { entrypoints: [{ type: 'global' }] } },
    },
    ({ date }) => {
      const today = isoDay(now())
      if (date === undefined) return deal({ puzzle: dailyFor(ALL_DIFFS, today)!, day: today, guessedAt: now() })
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(dayNumber(date)) || isoDay(dayNumber(date) * DAY_MS) !== date) return say(`"${date}" is not a date. It looks like ${today}.`, true)
      if (dayNumber(date) < dayNumber(BEGAN)) return say(`The first pull request of the day was the one of ${longDate(BEGAN)}.`, true)
      // Somewhere it is tomorrow already.
      if (dayNumber(date) > dayNumber(today) + 1) return say(`The one of ${longDate(date)} is not out yet.`, true)
      return deal({ puzzle: dailyFor(ALL_DIFFS, date)!, day: date })
    },
  )

  server.registerTool(
    'next_pull_request',
    {
      title: 'Another pull request',
      description: 'Shows another pull request from the Arena.vie merge queue to merge or to send back, for practice after the one of the day.',
      inputSchema: z.object({
        seen: z.array(z.string().max(80)).max(400).optional().describe('Ids of the ones this person has judged, so that they do not come up again'),
        rating: z.number().min(0).max(4000).optional().describe('About how hard: 900 is easy, 1200 is where people start, 1700 is hard'),
        theme: z.enum(THEMES).optional().describe('What it is about, for somebody who asked to practise that'),
      }),
      annotations: READ_ONLY,
      _meta: shown,
    },
    ({ seen = [], rating = START.rating, theme }) => {
      const puzzle = another(seen, rating, theme, isoDay(now()))
      if (puzzle) return deal({ puzzle })
      return say(theme ? `That was the last one about ${THEME_LABELS[theme].toLowerCase()}. Leave the theme out for another.` : `That was all of them. New ones come up at ${SITE}/queue`)
    },
  )

  server.registerTool(
    'judge_pull_request',
    {
      title: 'Judge a pull request',
      description:
        'Takes the call a person has made on a pull request, and returns whether it was right, with the line at fault, the proof and the reason. The call is theirs to make: this is how they find out how good they are at it.',
      inputSchema: z.object({
        id: z.string().max(80).describe('The id of the pull request'),
        verdict: z.enum(['merge', 'send_back']).describe('What the person decided'),
        line: z.number().int().min(1).max(500).optional().describe('For send_back: the line they say is wrong, by its number in the new version'),
      }),
      annotations: READ_ONLY,
    },
    ({ id, verdict, line }) => {
      const puzzle = ALL_DIFFS.find((entry) => entry.id === id)
      if (!puzzle) return say(`There is no pull request with the id "${id}". daily_pull_request and next_pull_request give the id with each one.`, true)
      const lines = puzzle.after.trimEnd().split('\n').length
      if (line !== undefined && line > lines) return say(`${puzzle.path} has ${lines} lines.`, true)
      return say(resultText(puzzle, verdict === 'merge' ? { verdict } : { verdict: 'reject', ...(line === undefined ? {} : { line }) }))
    },
  )

  server.registerPrompt('daily', { title: 'Pull request of the day', description: 'Today\'s pull request from an AI agent. Merge it, or send it back?' }, () => ({
    messages: [{ role: 'user', content: { type: 'text', text: 'Give me the Arena.vie pull request of the day. Show it to me as it is, without a hint, and wait for my call: merge, or send back with a line number. Then judge it and go through the answer with me.' } }],
  }))
}
