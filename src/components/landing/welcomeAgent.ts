/**
 * The welcome chat's first line of answers: a small intent router.
 *
 * A visitor on the landing page is usually signed out, and the model behind
 * the app's assistant is for signed in VIP accounts. So the questions a new
 * visitor actually asks (what is this round, where do I start, plan my prep,
 * how is it built) are answered here, instantly and for free, with buttons
 * that act on the page. Anything the router is not sure about goes to the
 * model when the visitor can use it, and to a short menu when they cannot.
 *
 * Matching is keyword scoring over normalized text: lower case, Vietnamese
 * diacritics folded away, so "lộ trình" and "lo trinh" both match. A tie goes
 * to the intent listed first, so the makers (diagram, image, video) and the
 * narrow ones (tips, scoring, modes) come before the broad "what is the AI
 * round".
 */
import { COMPANY_TAGS } from '../../data/companyTags'
import type { CompanyTag } from '../../problems/types'
import { VIP_OPEN_TO_ALL, VIP_PRICE, ADMIN_CONTACT } from '../../lib/vipInfo'
import { LANDING_FACTS } from './facts.gen'
import { ROUNDS } from './rounds'

export interface WelcomeAction {
  label: string
  /** A route in the app, or a #section on this page. */
  to: string
}

/**
 * Something the chat "makes" under its answer: a picture, a clip or a
 * diagram. All of them are drawn ahead of time (welcomeArtifacts.tsx); the
 * chat plays the making of them, and its "via" line says demo.
 */
export type WelcomeArtifact =
  | { kind: 'image'; id: 'bigo' | 'habits' }
  | { kind: 'video'; clip: string }
  | { kind: 'diagram'; id: 'agent-loop' | 'url-shortener' }

export interface WelcomeReply {
  intent: string
  /** Markdown. Links into the app are `/problem/slug` style. */
  text: string
  actions?: WelcomeAction[]
  suggestions?: string[]
  artifact?: WelcomeArtifact
}

export const MAIN_SUGGESTIONS = [
  'What is an AI-assisted interview?',
  "What is Stripe's loop?",
  'What is the merge queue?',
  'Draw the agent loop',
  'Plan two weeks of prep',
]

export const GREETING: WelcomeReply = {
  intent: 'greeting',
  text: "I'm **Owl**, the AI prep assistant on Arena.vie: ask me about AI-assisted interviews, or for a plan, a diagram or a cheat sheet.",
  suggestions: MAIN_SUGGESTIONS,
}

/** Lower case, diacritics folded (đ too), punctuation to spaces, padded for whole word matches. */
export function normalize(text: string): string {
  const folded = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim()
  return ` ${folded} `
}

const AI_ROUND_LINKS = [
  '- [Ride Fares](/problem/ai-ride-fares): Medium, 50 min. Start here.',
  '- [Expense Policy](/problem/ai-rippling-expense-policy): Hard, 50 min, Rippling style.',
  '- [Blob Storage Service](/problem/ai-microsoft-blob-service): Hard, 45 min, Microsoft style.',
  '- [Support Case Portal](/problem/ai-servicenow-case-portal): Hard, 45 min, ServiceNow style.',
  '- [Warehouse Reservations](/problem/ai-warehouse-reservations): Advanced, 60 min.',
].join('\n')

/** A company with an AI round of its own gets that round named. */
const COMPANY_ROUND: Partial<Record<CompanyTag, string>> = {
  rippling: '[Expense Policy](/problem/ai-rippling-expense-policy)',
  microsoft: '[Blob Storage Service](/problem/ai-microsoft-blob-service)',
  servicenow: '[Support Case Portal](/problem/ai-servicenow-case-portal)',
}

/** The first company named in the message, matched on its tag or its name. */
export function findCompany(text: string): CompanyTag | null {
  const normal = normalize(text)
  for (const [id, info] of Object.entries(COMPANY_TAGS) as [CompanyTag, (typeof COMPANY_TAGS)[CompanyTag]][]) {
    if (normal.includes(` ${id} `) || normal.includes(normalize(info.name))) return id
  }
  return null
}

function companyNote(company: CompanyTag): string {
  const name = COMPANY_TAGS[company].name
  const round = COMPANY_ROUND[company]
  const lead = round
    ? `For **${name}**, start with ${round}.`
    : `For **${name}**, filter the problem list by its tag.`
  const loop = LANDING_FACTS.loops[company] ? ` Its [interview loop](/loop/${company}) has every round in order.` : ''
  return `${lead}${loop} Confirm with your recruiter that AI is allowed.`
}

interface Intent {
  id: string
  /** Normalized phrases and how much each counts. */
  keys: [string, number][]
  reply: (message: string) => WelcomeReply
}

/** The clip for a message: the round it names, or the codebase round. */
function pickClip(normal: string): (typeof ROUNDS)[number] {
  const wanted: [RegExp, string][] = [
    [/ (system design|design|whiteboard) /, 'design'],
    [/ (review|pr) /, 'review'],
    [/ (algorithm|algorithms|leetcode) /, 'algorithms'],
    [/ (simulation|codesignal) /, 'simulation'],
    [/ (javascript|js|frontend|quiz) /, 'javascript'],
    [/ (oop|object oriented|parking lot|class design) /, 'oop'],
    [/ (integration|api) /, 'integration'],
  ]
  const id = wanted.find(([pattern]) => pattern.test(normal))?.[1] ?? 'debugging'
  return ROUNDS.find((round) => round.id === id)!
}

const MAKERS: Intent[] = [
  {
    id: 'diagram',
    keys: [['diagram', 5], ['flowchart', 5], ['flow chart', 5], ['mermaid', 5], ['draw', 4], ['sketch', 3], ['so do', 5], ['ve so do', 5]],
    reply: (message) => {
      const url = / (url|shortener|tinyurl|system design|rut gon) /.test(normalize(message))
      return url
        ? {
            intent: 'diagram',
            text: 'A starting design for a **URL shortener**.',
            artifact: { kind: 'diagram', id: 'url-shortener' },
            actions: [{ label: 'Practice this design', to: '/problem/design-url-shortener' }],
            suggestions: ['Draw the agent loop', 'Make a Big-O cheat sheet'],
          }
        : {
            intent: 'diagram',
            text: 'The **agent loop**: every write waits for your approval.',
            artifact: { kind: 'diagram', id: 'agent-loop' },
            actions: [{ label: 'Open Ride Fares', to: '/problem/ai-ride-fares' }],
            suggestions: ['Draw a URL shortener', 'Show a video walkthrough'],
          }
    },
  },
  {
    id: 'image',
    keys: [
      ['image', 5], ['picture', 5], ['poster', 5], ['cheat sheet', 5], ['cheatsheet', 5], ['wallpaper', 5], ['infographic', 5],
      ['tao anh', 5], ['hinh anh', 5], ['ve anh', 5],
    ],
    reply: (message) => {
      const bigo = / (big o|bigo|complexity|complexities|cheat sheet|cheatsheet|do phuc tap) /.test(normalize(message))
      return bigo
        ? {
            intent: 'image',
            text: 'A **Big-O cheat sheet** you can save.',
            artifact: { kind: 'image', id: 'bigo' },
            suggestions: ['Make a habits poster', 'Draw the agent loop'],
          }
        : {
            intent: 'image',
            text: 'The **five habits** that score well in an assessment.',
            artifact: { kind: 'image', id: 'habits' },
            suggestions: ['Make a Big-O cheat sheet', 'Show a video walkthrough'],
          }
    },
  },
  {
    id: 'video',
    keys: [['video', 5], ['clip', 5], ['movie', 4], ['animation', 4], ['record', 3], ['tao video', 5], ['phim', 4]],
    reply: (message) => {
      const round = pickClip(normalize(message))
      return {
        intent: 'video',
        text: `A short recording of the **${round.chip}** stage.`,
        artifact: { kind: 'video', clip: round.clip },
        actions: [{ label: 'Open this problem', to: `/problem/${round.sample}` }],
        suggestions: [
          round.id === 'design' ? 'Show a PR review video' : 'Show a system design video',
          'Draw the agent loop',
        ],
      }
    },
  },
]

const INTENTS: Intent[] = [
  ...MAKERS,
  {
    id: 'queue',
    keys: [
      ['merge queue', 5], ['would you merge', 5], ['merge this', 4], ['merge', 2], ['queue', 3], ['pull request', 3], ['pull requests', 3],
      ['review ai', 3], ['ai code', 3], ['generated code', 3], ['daily', 2], ['rating', 2], ['drill', 2],
    ],
    reply: () => ({
      intent: 'queue',
      text: [
        'A pull request, and one decision: **merge it or send it back**. Some are fine, and some break something the visible tests do not show.',
        'Your answer is checked by running the tests on both sides of the change. Play rated, take the one daily pull request, work a three minute shift, or drill the kinds you miss.',
      ].join('\n\n'),
      actions: [{ label: 'Open the merge queue', to: '/queue' }],
      suggestions: ['What is an AI-assisted interview?', 'Plan two weeks of prep'],
    }),
  },
  {
    id: 'loop',
    keys: [
      ['loop', 3], ['loops', 3], ['interview process', 4], ['hiring process', 4], ['how many rounds', 4], ['what rounds', 4], ['which rounds', 4],
      ['round by round', 4], ['onsite', 3], ['superday', 3], ['final round', 3], ['process', 2], ['interview at', 3], ['interview like', 3],
      ['quy trinh', 3], ['bao nhieu vong', 4], ['may vong', 4], ['phong van', 1],
    ],
    reply: (message) => {
      const company = findCompany(message)
      const rounds = company ? LANDING_FACTS.loops[company] : undefined
      if (!company || !rounds) {
        return {
          intent: 'loop',
          text: `${Object.keys(LANDING_FACTS.loops).length} companies, each with its rounds in order, as far as the company and its candidates describe them. Every round has problems to play, and a mock run puts the whole loop on the clock.`,
          actions: [{ label: 'See all loops', to: '/loops' }],
          suggestions: ["What is Rippling's loop?", "What is Microsoft's loop?"],
        }
      }
      const name = COMPANY_TAGS[company].name
      return {
        intent: 'loop',
        text: [
          `**${name}**, as far as the company and its candidates describe it:`,
          rounds.map((round, index) => `${index + 1}. ${round}`).join('\n'),
          'Each round has problems to play, and a mock run puts them all on the clock.',
        ].join('\n\n'),
        actions: [{ label: `Open ${name}'s loop`, to: `/loop/${company}` }],
        suggestions: [`Plan it for ${name}`, 'What is the merge queue?'],
      }
    },
  },
  {
    id: 'own-agent',
    keys: [
      ['my own agent', 5], ['own agent', 5], ['bring my', 4], ['mcp', 5], ['connect', 3], ['claude code', 4], ['codex', 4], ['cursor', 3],
      ['my agent', 4], ['in claude', 4], ['in chatgpt', 4], ['app', 1], ['ket noi', 3],
    ],
    reply: () => ({
      intent: 'own-agent',
      text: [
        'Claude Code, Codex, Cursor or any other agent that speaks **MCP** can join an AI round with a code. It reads the files and runs the tests, and every edit it wants to make waits for your yes in this tab.',
        'The same address puts the merge queue into a chat, with the diff to read and the two buttons.',
      ].join('\n\n'),
      actions: [{ label: 'Set it up', to: '/agents' }],
      suggestions: ['Can I use a local model?', 'What is the merge queue?'],
    }),
  },
  {
    id: 'local-model',
    keys: [
      ['local model', 5], ['local models', 5], ['localhost', 5], ['ollama', 5], ['lm studio', 5], ['llama cpp', 5], ['offline', 3], ['webgpu', 4],
      ['on my computer', 4], ['on my machine', 4], ['own model', 4], ['without a key', 3], ['api key', 3], ['private', 2], ['privacy', 2], ['local', 3],
    ],
    reply: () => ({
      intent: 'local-model',
      text: [
        'Yes. The assistant can run on your computer: in **Ollama**, **LM Studio** or **llama.cpp**, or as a small model inside this browser tab, downloaded once. No key and no account.',
        'A small model gets more wrong than a big one, so there is more for you to catch.',
      ].join('\n\n'),
      actions: [
        { label: 'How it works', to: '/agents' },
        { label: 'Open Ride Fares', to: '/problem/ai-ride-fares' },
      ],
      suggestions: ['Can I bring my own agent?', 'How is it scored?'],
    }),
  },
  {
    id: 'modes',
    keys: [['agent mode', 3], ['chat mode', 3], ['chat or agent', 3], ['agent', 1], ['difference', 1], [' vs ', 1], ['tools', 1], ['tool', 1]],
    reply: () => ({
      intent: 'modes',
      text: [
        '**Chat mode** answers questions about the files you share.',
        '**Agent mode** works in the repository with four tools (`list_files`, `read_file`, `write_file`, `run_command`), and each write waits for your approval.',
        '**Rook** is a scripted agent that needs no account. Some of its changes are wrong on purpose.',
      ].join('\n\n'),
      actions: [{ label: 'Open Ride Fares', to: '/problem/ai-ride-fares' }],
      suggestions: ['Can I bring my own agent?', 'What lowers my score?'],
    }),
  },
  {
    id: 'scoring',
    keys: [
      ['score', 2], ['scored', 3], ['scoring', 3], ['scorecard', 3], ['graded', 3], ['grade', 2], ['rubric', 3], ['marked down', 3], ['judge', 2],
      ['evaluate', 2], ['evaluated', 2], ['cham diem', 3], ['danh gia', 2], ['interviewers look', 3], ['look for', 2],
    ],
    reply: () => ({
      intent: 'scoring',
      text: [
        'Five dimensions, each scored 1 to 4:',
        '- **Correctness**: anchored on the hidden tests.',
        '- **Code quality**: readable code, small changes.',
        '- **Problem solving**: finding the real cause.',
        '- **Verification**: running the tests before you finish.',
        '- **AI use**: specific prompts, and reading every diff.',
        '',
        'The review after the round also replays every change you accepted or rejected and runs the tests on both sides of it. That gives a judgment score out of 100, with no model involved.',
      ].join('\n'),
      actions: [{ label: 'Sample scorecard', to: '#ai-round' }],
      suggestions: ['Assessment tips', 'Start an assessment'],
    }),
  },
  {
    id: 'tips',
    keys: [
      ['tip', 3], ['tips', 3], ['tips for', 2], ['advice', 3], ['mistake', 3], ['mistakes', 3], ['best practice', 3], ['how to use', 2],
      ['avoid', 2], ['meo', 3], ['kinh nghiem', 3], ['should i', 1],
    ],
    reply: () => ({
      intent: 'tips',
      text: [
        'Five habits that score well:',
        '1. Read the README before your first prompt.',
        '2. Ask for one scoped change at a time.',
        '3. Share the files the change depends on.',
        '4. Read every diff, and never let it edit the tests.',
        '5. Run the tests yourself, then explain the fix.',
      ].join('\n'),
      actions: [{ label: 'Open Ride Fares', to: '/problem/ai-ride-fares' }],
      suggestions: ['How is it scored?', 'Plan two weeks of prep'],
    }),
  },
  {
    id: 'start',
    keys: [
      ['start', 2], ['start me', 4], ['try', 2], ['begin', 2], ['first', 1], ['practice', 1], ['which round', 2], ['recommend', 2],
      ['suggest', 2], ['bat dau', 3], ['luyen', 2], ['drop me', 4], ['problem', 1],
    ],
    reply: (message) => {
      const company = findCompany(message)
      return {
        intent: 'start',
        text: ['The AI-assisted assessments:', AI_ROUND_LINKS, company ? companyNote(company) : 'Start in chat mode, then try agent mode.'].join('\n\n'),
        actions: [
          { label: 'Open Ride Fares', to: '/problem/ai-ride-fares' },
          { label: 'Browse problems', to: '/problems' },
        ],
        suggestions: ['Assessment tips', 'Plan two weeks of prep'],
      }
    },
  },
  {
    id: 'plan',
    keys: [
      ['plan', 3], ['roadmap', 3], ['schedule', 3], ['week', 2], ['weeks', 2], ['days', 1], ['prepare', 2], ['prep', 2],
      ['study', 2], ['lo trinh', 3], ['ke hoach', 3], ['chuan bi', 3], ['on tap', 3],
    ],
    reply: (message) => {
      const company = findCompany(message)
      return {
        intent: 'plan',
        text: [
          '**Week 1: fundamentals**',
          '- Days 1 to 3: timed algorithms, such as [Top K Frequent](/problem/microsoft-top-k-frequent) and [LRU Cache](/problem/lru-cache).',
          '- Days 4 to 5: [Debug: Cart Totals](/problem/debug-cart-totals).',
          '- Days 6 to 7: the [wallet transfers PR review](/problem/review-wallet-transfer).',
          '',
          '**Week 2: the AI-assisted assessment**',
          '- Days 8 to 10: [Ride Fares](/problem/ai-ride-fares) in chat mode, then [Expense Policy](/problem/ai-rippling-expense-policy).',
          '- Days 11 to 12: the same assessments in agent mode.',
          '- Day 13: [Design a URL Shortener](/problem/design-url-shortener).',
          '- Every day: one pull request in the [merge queue](/queue).',
          company && LANDING_FACTS.loops[company]
            ? `- Day 14: [${COMPANY_TAGS[company].name}'s loop](/loop/${company}) as a mock run.`
            : '- Day 14: a mock interview in an [interview room](/interview).',
          company ? `\n${companyNote(company)}` : '\nName your company and I will tailor the plan.',
        ].join('\n'),
        actions: [
          { label: 'Open the roadmap', to: '/roadmap' },
          { label: 'Start day 1', to: '/problem/microsoft-top-k-frequent' },
        ],
        suggestions: company ? ['Assessment tips', 'How is it scored?'] : ['Plan it for Rippling', 'Plan it for Microsoft'],
      }
    },
  },
  {
    id: 'ai-round',
    keys: [
      ['ai assisted', 3], ['ai round', 3], ['ai interview', 3], ['ai allowed', 3], ['with ai', 2], ['ai in the room', 3],
      ['copilot', 2], ['chatgpt', 2], ['what is', 1], ['how does', 1], ['work', 1],
      ['phong van ai', 3], ['vong ai', 3],
    ],
    reply: () => ({
      intent: 'ai-round',
      text: [
        'In an AI-assisted coding interview you work in an unfamiliar repository with an AI assistant, and you are evaluated on **how** you use it.',
        'On Arena.vie you practice it in chat mode or agent mode, then receive a scorecard across five dimensions.',
      ].join('\n\n'),
      actions: [
        { label: 'Open Ride Fares', to: '/problem/ai-ride-fares' },
        { label: 'How it works', to: '#ai-round' },
      ],
      suggestions: ['Chat or agent mode?', 'What lowers my score?', 'Plan two weeks of prep'],
    }),
  },
  {
    id: 'built',
    keys: [
      ['built', 3], ['build', 2], ['stack', 3], ['architecture', 3], ['tech', 2], ['under the hood', 3], ['engineer', 1],
      ['hiring', 2], ['recruiter', 2], ['who made', 3], ['who built', 3], ['creator', 3], ['author', 2], ['source', 1],
      ['how do you work', 3], ['llm', 2], ['model', 1], ['rag', 1],
    ],
    reply: () => ({
      intent: 'built',
      text: [
        `Arena.vie is built by ${ADMIN_CONTACT.name}.`,
        '- **Agent loop in the browser**: tools run against your workspace, capped at 16 steps.',
        '- **Prompts on the server**: a Supabase edge function builds and validates every request.',
        '- **Routing with fallback**: ordered models per request kind, streamed over SSE.',
        '- **Anchored LLM judge**: a JSON scorecard anchored on hidden test results.',
        '- **A judgment score without a model**: every accept and reject is checked by running the tests both ways.',
        '- **An MCP server**: your own agent joins a round, and the merge queue plays inside a chat.',
        '- **Small models on your computer**: a grammar holds their answers in shape, and a traced test run shows them which call went wrong.',
        '- **Live evals**: `npm run check-ai` drives the agent loop against real pytest.',
      ].join('\n'),
      actions: [{ label: 'See it in action', to: '#ai-round' }],
      suggestions: ['What is an AI-assisted interview?', 'Start an assessment'],
    }),
  },
  {
    id: 'pricing',
    keys: [['price', 3], ['pricing', 3], ['cost', 3], ['free', 2], ['vip', 3], ['pay', 2], ['paid', 2], ['how much', 3], ['bao nhieu', 3], ['mien phi', 3]],
    reply: () => ({
      intent: 'pricing',
      text: VIP_OPEN_TO_ALL
        ? `**Everything is free right now**, with no account.\n\n**When VIP starts:** mock interview rooms, every algorithms problem and 10 classic OOP problems stay free. The rest is one payment of ${VIP_PRICE}, no subscription.`
        : `**Free:** mock interview rooms, every algorithms problem and 10 classic OOP problems.\n\n**VIP, one payment of ${VIP_PRICE}:** everything else. No subscription.`,
      actions: [{ label: 'See VIP', to: '/vip' }],
      suggestions: ['Start an assessment', 'What is an AI-assisted interview?'],
    }),
  },
  {
    id: 'languages',
    keys: [['python', 2], ['javascript', 2], ['java', 2], ['c++', 2], ['language', 2], ['languages', 2], ['ngon ngu', 3], ['install', 2]],
    reply: () => ({
      intent: 'languages',
      text: 'Python and JavaScript, both in your browser with nothing to install. Java and C++ are not supported.',
      suggestions: ['Start an assessment', 'How is this built?'],
    }),
  },
  {
    id: 'mock',
    keys: [['mock', 3], ['friend', 3], ['room', 2], ['peer', 3], ['pair', 1], ['together', 2], ['ban be', 3]],
    reply: () => ({
      intent: 'mock',
      text: 'Host a room and share the six character code. You get a shared editor, a clock, audio and video, and your peer needs no account.',
      actions: [{ label: 'Open the lobby', to: '/interview' }],
      suggestions: ['Plan two weeks of prep'],
    }),
  },
  {
    id: 'rounds',
    keys: [
      ['algorithm', 2], ['algorithms', 2], ['leetcode', 3], ['system design', 3], ['debug', 2], ['debugging', 2],
      ['pr review', 3], ['code review', 3], ['oop', 3], ['simulation', 3], ['codesignal', 3], ['other rounds', 3], ['rounds', 1],
    ],
    reply: () => ({
      intent: 'rounds',
      text: ['A sample problem for each interview stage:', ROUNDS.map((round) => `- [${round.name}](/problem/${round.sample})`).join('\n')].join('\n\n'),
      actions: [{ label: 'All interview stages', to: '#rounds' }],
      suggestions: ['Start an assessment', 'Plan two weeks of prep'],
    }),
  },
  {
    id: 'who',
    keys: [['who are you', 3], ['what are you', 3], ['are you ai', 3], ['are you a bot', 3], ['owl', 2], ['ban la ai', 3]],
    reply: () => ({
      intent: 'who',
      text: "I'm Owl, the AI prep assistant on Arena.vie. Inside the app I see the problem statement and your draft, and I give hints in steps.",
      suggestions: MAIN_SUGGESTIONS,
    }),
  },
  {
    id: 'greeting',
    keys: [['hi', 2], ['hello', 2], ['hey', 2], ['yo', 2], ['chao', 2], ['xin chao', 3], ['good morning', 2]],
    reply: () => GREETING,
  },
  {
    id: 'thanks',
    keys: [['thanks', 3], ['thank you', 3], ['thx', 3], ['cam on', 3], ['bye', 3], ['great', 1], ['cool', 1]],
    reply: () => ({
      intent: 'thanks',
      text: 'Good luck with your interview.',
      actions: [{ label: 'Start practicing', to: '/problems' }],
    }),
  },
]

/** The lowest score a router answer needs. Below it, the model or the menu takes over. */
export const CONFIDENT = 2

export interface Routed {
  reply: WelcomeReply
  score: number
}

/** The best intent for a message, or null when nothing reaches CONFIDENT. */
export function route(message: string): Routed | null {
  const normal = normalize(message)
  let best: { intent: Intent; score: number } | null = null
  for (const intent of INTENTS) {
    let score = 0
    for (const [key, weight] of intent.keys) {
      if (normal.includes(` ${key.trim()} `)) score += weight
    }
    if (score > (best?.score ?? 0)) best = { intent, score }
  }
  if (!best || best.score < CONFIDENT) {
    // A company on its own is a question about its interview.
    const company = findCompany(message)
    if (company) return { reply: INTENTS.find((intent) => intent.id === 'loop')!.reply(message), score: CONFIDENT }
    return null
  }
  return { reply: best.intent.reply(message), score: best.score }
}

/** What the router says when it is unsure and no model is available. */
export const FALLBACK: WelcomeReply = {
  intent: 'fallback',
  text: 'I do not have a prepared answer for that. Try one of these:',
  suggestions: MAIN_SUGGESTIONS,
}
