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
import { VIP_PRICE, ADMIN_CONTACT } from '../../lib/vipInfo'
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
  'Draw the agent loop as a diagram',
  'Make me a Big-O cheat sheet image',
  'Show me a video of a round',
  'Plan my two weeks of prep',
]

export const GREETING: WelcomeReply = {
  intent: 'greeting',
  text: "Hi, I'm **Owl**, the prep agent on Arena.vie.\n\nGot a coding round where AI is allowed in the room? I can explain how it is graded, plan your prep, draw a diagram, or make you a cheat sheet. What's on your calendar?",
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
  '- [Ride Fares](/problem/ai-ride-fares): Medium, 50 min. The best first one.',
  '- [Expense Policy](/problem/ai-rippling-expense-policy): Medium, 50 min, in the shape of Rippling reports.',
  '- [Blob Storage Service](/problem/ai-microsoft-blob-service): Medium, 45 min, in the shape of Microsoft reports.',
  "- [Support Case Portal](/problem/ai-servicenow-case-portal): Medium, 45 min, in the shape of ServiceNow's prep guide. You review what another assistant wrote.",
  '- [Warehouse Reservations](/problem/ai-warehouse-reservations): Hard, 60 min.',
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
    ? `For **${name}**, swap the first AI round for ${round}, which is built in the shape candidates report.`
    : `For **${name}**, filter the list by its tag to see the problems built from its reports.`
  return `${lead} Ask your recruiter whether AI is allowed in your loop; it varies by team.`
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
  ]
  const id = wanted.find(([pattern]) => pattern.test(normal))?.[1] ?? 'debugging'
  return ROUNDS.find((round) => round.id === id && round.media.kind === 'video') ?? ROUNDS.find((round) => round.id === 'debugging')!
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
            text: 'Here is a starting design for a **URL shortener**. In the round, say why the cache sits in front of the database and how short codes stay unique across servers.',
            artifact: { kind: 'diagram', id: 'url-shortener' },
            actions: [{ label: 'Practice it', to: '/problem/design-url-shortener' }],
            suggestions: ['Draw the agent loop as a diagram', 'Make me a Big-O cheat sheet image'],
          }
        : {
            intent: 'diagram',
            text: 'Here is how the **agent** works in the AI round. Every write stops at you before it touches the workspace, and each test result goes back to the model.',
            artifact: { kind: 'diagram', id: 'agent-loop' },
            actions: [{ label: 'Try it on Ride Fares', to: '/problem/ai-ride-fares' }],
            suggestions: ['Draw a URL shortener diagram', 'Show me a video of a round'],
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
            text: 'Here is a **Big-O cheat sheet** you can save. Say each cost out loud as you code; interviewers listen for it.',
            artifact: { kind: 'image', id: 'bigo' },
            suggestions: ['Make a poster of the AI round habits', 'Draw the agent loop as a diagram'],
          }
        : {
            intent: 'image',
            text: 'Here is a poster of the **five habits** that score well in the AI round. Pin it next to your screen.',
            artifact: { kind: 'image', id: 'habits' },
            suggestions: ['Make me a Big-O cheat sheet image', 'Show me a video of a round'],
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
        text: `Here is a short clip of a **${round.chip}** round.`,
        artifact: { kind: 'video', clip: round.media.name },
        actions: [{ label: 'Open this round', to: `/problem/${round.sample}` }],
        suggestions: [
          round.id === 'design' ? 'Show me a video of a PR review round' : 'Show me a video of a system design round',
          'Draw the agent loop as a diagram',
        ],
      }
    },
  },
]

const INTENTS: Intent[] = [
  ...MAKERS,
  {
    id: 'modes',
    keys: [['agent mode', 3], ['chat mode', 3], ['chat or agent', 3], ['agent', 1], ['difference', 1], [' vs ', 1], ['tools', 1], ['tool', 1]],
    reply: () => ({
      intent: 'modes',
      text: [
        '**Chat mode** answers about the files you share. You stay in control of every line, so it is the safer way to start and it shows the interviewer how you think.',
        '**Agent mode** works the repo itself with four tools: `list_files`, `read_file`, `write_file` and `run_command` (pytest and python only). It reads before it writes, and each write waits for your Accept.',
        'A good rhythm: use chat to find the root cause, then hand the agent a small, scoped change and read its diff before you accept.',
      ].join('\n\n'),
      actions: [{ label: 'Try it on Ride Fares', to: '/problem/ai-ride-fares' }],
      suggestions: ['What gets me marked down?', 'Start me on an AI round'],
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
        'The scorecard rates five things from 1 to 4. A 3 is a solid pass at intern or new grad level.',
        '- **Correctness**: anchored on the hidden tests.',
        '- **Code quality**: readable Python that fits the code around it. Small changes over rewrites.',
        '- **Problem solving**: did you find the real cause, judged from your diff and your prompts.',
        '- **Verification**: did you run the tests before saying done.',
        '- **AI use**: high for specific prompts, rejecting bad output and owning the code. Low for pasting the whole task, accepting everything unread, or letting the agent edit the tests.',
      ].join('\n'),
      actions: [{ label: 'See a sample scorecard', to: '#ai-round' }],
      suggestions: ['Give me tips for the AI round', 'Start me on an AI round'],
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
        '1. **Read the README before your first prompt.** Exact rounding, ordering and error types decide the hidden tests.',
        '2. **Do not paste the whole task.** Ask for one scoped change at a time. At least one candidate was told this outright.',
        '3. **Share the right files.** Most wrong answers come from the model never seeing the helper next door.',
        '4. **Read every diff.** Reject what you cannot explain, and never let it edit the tests.',
        '5. **Run the tests yourself, then say why the fix is right.** Narrating is half the signal.',
      ].join('\n'),
      actions: [{ label: 'Practice on Ride Fares', to: '/problem/ai-ride-fares' }],
      suggestions: ['How is it scored?', 'Plan my two weeks of prep'],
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
        text: ['Four AI rounds, each a small Python repo in stages:', AI_ROUND_LINKS, company ? companyNote(company) : 'Start in chat mode, then try agent mode once you have found the bug yourself.'].join('\n\n'),
        actions: [
          { label: 'Open Ride Fares', to: '/problem/ai-ride-fares' },
          { label: 'Browse every problem', to: '/problems' },
        ],
        suggestions: ['Give me tips for the AI round', 'Plan my two weeks of prep'],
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
          '**Week 1: the skills the AI will not cover for you**',
          '- Days 1 to 3: timed algorithms, like [Top K Frequent](/problem/microsoft-top-k-frequent) and [LRU Cache](/problem/lru-cache).',
          '- Days 4 to 5: reading code you did not write, in [Debug: Cart Totals](/problem/debug-cart-totals).',
          '- Days 6 to 7: reviewing it, in the [wallet transfers PR review](/problem/review-wallet-transfer).',
          '',
          '**Week 2: the AI round itself**',
          '- Days 8 to 10: [Ride Fares](/problem/ai-ride-fares) in chat mode, then [Expense Policy](/problem/ai-rippling-expense-policy).',
          '- Days 11 to 12: the same rounds in agent mode. Read the scorecard and fix your lowest dimension.',
          '- Day 13: [Design a URL Shortener](/problem/design-url-shortener).',
          '- Day 14: a full mock with a friend in an [interview room](/interview).',
          company ? `\n${companyNote(company)}` : '\nTell me the company and I will tailor it.',
        ].join('\n'),
        actions: [
          { label: 'Open the roadmap', to: '/roadmap' },
          { label: 'Start day 1', to: '/problem/microsoft-top-k-frequent' },
        ],
        suggestions: company ? ['Give me tips for the AI round', 'How is it scored?'] : ['Plan it for Rippling', 'Plan it for Microsoft'],
      }
    },
  },
  {
    id: 'ai-round',
    keys: [
      ['ai assisted', 3], ['ai round', 3], ['ai interview', 3], ['ai allowed', 3], ['with ai', 2], ['ai in the room', 3],
      ['copilot', 2], ['cursor', 2], ['claude code', 2], ['chatgpt', 2], ['what is', 1], ['how does', 1], ['work', 1],
      ['phong van ai', 3], ['vong ai', 3],
    ],
    reply: () => ({
      intent: 'ai-round',
      text: [
        'In an AI-assisted coding round you get a repository you have never seen, a spec and a clock, and you are allowed to use an assistant. Companies like Meta, Canva and Rippling have started running them.',
        'The catch: you are graded on **how** you use it, not only on whether the tests pass.',
        'Here you practice exactly that:',
        '- **Chat mode**: share the files you choose and ask questions.',
        '- **Agent mode**: it reads, writes and runs pytest through tools. Every write is a diff you accept or reject.',
        '- **Scorecard**: correctness, code quality, problem solving, verification and AI use, 1 to 4 each, with a hire verdict.',
      ].join('\n\n'),
      actions: [
        { label: 'Try the Ride Fares round', to: '/problem/ai-ride-fares' },
        { label: 'See how the round works', to: '#ai-round' },
      ],
      suggestions: ['Chat mode or agent mode?', 'What gets me marked down?', 'Plan my two weeks of prep'],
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
        `Arena.vie is built by ${ADMIN_CONTACT.name}. The AI side, briefly:`,
        '- **Agent loop in the browser.** The model only decides; tools run against your workspace, one call at a time, capped at 16 steps.',
        '- **Prompts on the server.** A Supabase edge function builds the prompt for each request kind and validates every request, so it is never an open proxy.',
        '- **Routing with fallback.** Each kind has its own ordered models, token budget and reasoning effort. Chat streams over SSE.',
        '- **An anchored LLM judge.** One JSON scorecard against a rubric, anchored on hidden test results.',
        '- **Live evals.** `npm run check-ai` drives the agent loop against real pytest.',
        '',
        'And this chat: your message hits a keyword intent router first, so common questions are instant and free. Open questions go to the model when you are signed in with access.',
      ].join('\n'),
      actions: [{ label: 'See the architecture', to: '#stack' }],
      suggestions: ['What is an AI-assisted interview?', 'Start me on an AI round'],
    }),
  },
  {
    id: 'pricing',
    keys: [['price', 3], ['pricing', 3], ['cost', 3], ['free', 2], ['vip', 3], ['pay', 2], ['paid', 2], ['how much', 3], ['bao nhieu', 3], ['mien phi', 3]],
    reply: () => ({
      intent: 'pricing',
      text: `**Free:** the mock interview rooms, every algorithms problem and 10 classic OOP problems.\n\n**VIP, ${VIP_PRICE} once:** everything else, including the AI rounds, the scorecard and Owl inside the app. No subscription.`,
      actions: [{ label: 'See pricing', to: '#pro' }],
      suggestions: ['Start me on an AI round', 'What is an AI-assisted interview?'],
    }),
  },
  {
    id: 'languages',
    keys: [['python', 2], ['javascript', 2], ['java', 2], ['c++', 2], ['language', 2], ['languages', 2], ['ngon ngu', 3], ['install', 2]],
    reply: () => ({
      intent: 'languages',
      text: 'Python and JavaScript, both running in your browser with nothing to install. The AI rounds are Python repos with a real pytest terminal (Pyodide, about 10 MB, downloaded once). Java and C++ are not supported yet.',
      suggestions: ['Start me on an AI round', 'How is this built?'],
    }),
  },
  {
    id: 'mock',
    keys: [['mock', 3], ['friend', 3], ['room', 2], ['peer', 3], ['pair', 1], ['together', 2], ['ban be', 3]],
    reply: () => ({
      intent: 'mock',
      text: 'Host a room, share the six character code, and run the round together: one shared editor, a clock, audio and video, and private notes only the interviewer sees. Your friend joins as a guest, no account needed.',
      actions: [{ label: 'Open the interview lobby', to: '/interview' }],
      suggestions: ['Plan my two weeks of prep'],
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
      text: ['The AI round is one of eight round types here. A sample of each:', ROUNDS.map((round) => `- [${round.name}](/problem/${round.sample})`).join('\n')].join('\n\n'),
      actions: [{ label: 'See all the rounds', to: '#rounds' }],
      suggestions: ['Start me on an AI round', 'Plan my two weeks of prep'],
    }),
  },
  {
    id: 'who',
    keys: [['who are you', 3], ['what are you', 3], ['are you ai', 3], ['are you a bot', 3], ['owl', 2], ['ban la ai', 3]],
    reply: () => ({
      intent: 'who',
      text: "I'm Owl, the prep agent on Arena.vie. On this page I answer common questions from a fast intent router. Inside the app I'm backed by a model: on a problem I can see the statement and your draft, and I give hints in steps instead of answers.",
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
      text: "Good luck in there. I'm in the corner of every page of the app if you need a nudge.",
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
    const company = findCompany(message)
    if (company) return { reply: INTENTS.find((intent) => intent.id === 'start')!.reply(message), score: CONFIDENT }
    return null
  }
  return { reply: best.intent.reply(message), score: best.score }
}

/** What the router says when it is unsure and no model is available. */
export const FALLBACK: WelcomeReply = {
  intent: 'fallback',
  text: "I'm not sure about that one from here. I'm best at these, or sign in with access and I can answer open questions with the full model:",
  suggestions: MAIN_SUGGESTIONS,
}
