import type { CompanyTag, Problem } from '../problems/types'

/**
 * Display data for the company tags on problems. A tag means the problem was
 * taken from, or closely mirrors, a round that company runs, and the
 * statement says which report it came from.
 */
export interface CompanyTagInfo {
  id: CompanyTag
  name: string
  /** The company's logo, or null for one with no logo on file. */
  logo: string | null
  /** The letter on the tile when there is no logo. */
  mark: string
  /** Which categorical accent tints the tile, so neighbouring tags differ. */
  tone: 1 | 2 | 3 | 4
  /** One line for the filter's tooltip: which rounds the tagged problems cover. */
  rounds: string
}

export const COMPANY_TAGS: Record<CompanyTag, CompanyTagInfo> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    logo: '/logos/company/gemini.svg',
    mark: 'G',
    tone: 1,
    rounds: 'Technical screen, pair programming on a skeleton, 60 minute OOP round, take-homes',
  },
  hubspot: {
    id: 'hubspot',
    name: 'HubSpot',
    logo: '/logos/company/hubspot.svg',
    mark: 'H',
    tone: 3,
    rounds: 'CodeSignal 4 level OA, HTTP GET coding round, API take-home, live coding',
  },
  rippling: {
    id: 'rippling',
    name: 'Rippling',
    logo: '/logos/company/rippling.svg',
    mark: 'R',
    tone: 2,
    rounds: 'HackerRank OA, 60 minute CodePair rounds (LeetCode medium/hard with follow-ups, code must run), practical OOP classics from SDE-1 up',
  },
  microsoft: {
    id: 'microsoft',
    name: 'Microsoft',
    logo: '/logos/company/microsoft.svg',
    mark: 'M',
    tone: 4,
    rounds: 'Intern final: two 45 minute rounds, behavioral plus one LeetCode medium each, scale or concurrency follow-ups, light storage design on Azure teams',
  },
  adobe: {
    id: 'adobe',
    name: 'Adobe',
    logo: '/logos/company/adobe.svg',
    mark: 'A',
    tone: 1,
    rounds: 'HackerRank OA (about three mediums) or a take-home, one live LeetCode medium (25 to 45 min, explain your OA code), behavioral or hiring manager round; FY27 intern interviews add a bug-fix and a code-review question',
  },
  amazon: {
    id: 'amazon',
    name: 'Amazon',
    logo: '/logos/company/amazon.svg',
    mark: 'A',
    tone: 3,
    rounds: 'HackerRank OA: 100 minutes, one story wrapped DSA question plus an AI assisted repo debugging task, then a work simulation; final: one or two 60 minute rounds, Leadership Principles plus one LeetCode easy to medium each',
  },
  decagon: {
    id: 'decagon',
    name: 'Decagon',
    logo: '/logos/company/decagon.png',
    mark: 'D',
    tone: 4,
    rounds: 'Recruiter call, 45 minute practical phone screen (one stateful class or counting problem with follow-ups, Python or TypeScript), system design screen, onsite with AI coding, system design, project deep dive and culture',
  },
  doordash: {
    id: 'doordash',
    name: 'DoorDash',
    logo: '/logos/company/doordash.svg',
    mark: 'D',
    tone: 1,
    rounds: 'Intern final, about 3 hours back to back: 1 hour LeetCode round (easy to medium, binary search and sliding window reported), 1 hour Interactive Coding Round on a long codebase, 30 minute EM values interview; no OA in most intern reports, code must run',
  },
  google: {
    id: 'google',
    name: 'Google',
    logo: '/logos/company/google.svg',
    mark: 'G',
    tone: 3,
    rounds: 'Optional OA (2 problems, 90 min), then two back-to-back 45 minute rounds in a shared doc: one LeetCode medium with a follow-up (trees, graphs, intervals, arrays), an extra round when they split, then team match',
  },
  intuit: {
    id: 'intuit',
    name: 'Intuit',
    logo: '/logos/company/intuit.svg',
    mark: 'I',
    tone: 2,
    rounds: 'Intern: OA (Glider, HackerRank or Karat; DSA, often BFS/DFS graphs), at most one 45-60 minute live round (LeetCode easy/medium or a Karat OOP debug-and-extend), behavioral on Intuit values; no craft demo for interns. New grad OA adds SQL and Bash, then a take-home build and a project review',
  },
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn',
    logo: '/logos/company/linkedin.svg',
    mark: 'L',
    tone: 4,
    rounds: 'HackerRank OA (2 coding questions), recruiter call, intern final: 1 hour technical with two LeetCode mediums and hand dry runs, plus 1 hour with the hiring manager',
  },
  meta: {
    id: 'meta',
    name: 'Meta',
    logo: '/logos/company/meta.svg',
    mark: 'M',
    tone: 1,
    rounds: 'Intern: 70 minute 4 question OA, then one or two 45 minute rounds of two Meta tagged LeetCode questions each, trees common; full time adds a 4 level CodeSignal OA and AI-enabled coding',
  },
  mongodb: {
    id: 'mongodb',
    name: 'MongoDB',
    logo: '/logos/company/mongodb.svg',
    mark: 'M',
    tone: 2,
    rounds: 'Intern: recruiter screen, 60 minute Karat screen (two LeetCode easy to medium plus complexity), final of three 45 minute rounds (OOP programming, LeetCode, behavioral); full time loops lean on concurrency',
  },
  notion: {
    id: 'notion',
    name: 'Notion',
    logo: '/logos/company/notion.svg',
    mark: 'N',
    tone: 3,
    rounds: 'Intern: 15 min talent call, 3 hour React + TS take-home, 2 hour onsite (60 min practical coding on CodeSignal, 60 min take-home review + TS debugging), 45 min EM chat, no AI tools',
  },
  persona: {
    id: 'persona',
    name: 'Persona',
    logo: '/logos/company/persona.png',
    mark: 'P',
    tone: 4,
    rounds: 'Intern OA: HackerRank LeetCode mediums (intervals, coin change) through 2022, a practical file downloader in 2023; full time: CodeSignal multi-level OA, 60 minute AI-enabled practical screen (go-link shortener), onsite with code review, data modeling and refactoring',
  },
  servicenow: {
    id: 'servicenow',
    name: 'ServiceNow',
    logo: '/logos/company/servicenow.png',
    mark: 'S',
    tone: 2,
    rounds: "Summer 2027 US intern final, from the recruiter's prep guide (Dec 2026): three rounds back to back, a 30 minute manager round (behavioral, a 2 minute intro, your questions), a 45 minute AI-enabled exercise judged on how you check AI output (errors, security risks, hallucinations), and 45 minutes of coding without AI where you explain aloud and write tests; rated on applied problem solving with AI, systems and customer thinking, collaboration and adaptability, ethical judgement and learning ability; earlier 2026 reports: one to three 30 to 60 minute rounds (often live on HackerRank) with a resume deep dive and live object oriented design (booking, vending machine, parking lot) with questions on every few lines, next to LeetCode easy/medium, and one HackerRank code review of a prepopulated refactoring kata (Oct 2026); India loops add a HackerRank OA with DSA, SQL and a prompt engineering task; AI tools only in the round where ServiceNow says to use them",
  },
  stripe: {
    id: 'stripe',
    name: 'Stripe',
    logo: '/logos/company/stripe.svg',
    mark: 'S',
    tone: 4,
    rounds: 'HackerRank OA (one 60 minute practical question in 3 to 5 parts), 45 to 60 minute multi-part coding screens on parsing and business logic, onsite adds integration (HTTP and JSON) and bug squash rounds',
  },
  tesla: {
    id: 'tesla',
    name: 'Tesla',
    logo: '/logos/company/tesla.svg',
    mark: 'T',
    tone: 1,
    rounds: 'Team specific: recruiter screen, one or two 45 minute rounds with one LeetCode easy or medium each (grids, graphs, strings), threading and C++ on Autopilot and Optimus teams, a hiring manager resume deep dive; some intern pipelines start with a short OA',
  },
  ziprecruiter: {
    id: 'ziprecruiter',
    name: 'ZipRecruiter',
    logo: '/logos/company/ziprecruiter.png',
    mark: 'Z',
    tone: 3,
    rounds: 'CodeSignal OA (4 level ICF: banking system or key-field-value store since late 2025, 4 question GCA before), recruiter call with sponsorship check, 50 minute CodeSignal phone screen in progressive parts (restaurant voting)',
  },
  morganstanley: {
    id: 'morganstanley',
    name: 'Morgan Stanley',
    logo: '/logos/company/morganstanley.png',
    mark: 'M',
    tone: 2,
    rounds: 'Technology Summer Analyst (US): HireVue (3 behavioral prompts), usually no OA in the US (HackerRank with 2 LeetCode, 2 SQL and CS multiple choice in Hong Kong, SHL in India), then a Superday of one or two 40 to 45 minute interviews with engineers: two or three LeetCode easy to medium, core values, a resume deep dive and a few OOP questions, sometimes a case study',
  },
  janestreet: {
    id: 'janestreet',
    name: 'Jane Street',
    logo: '/logos/company/janestreet.svg',
    mark: 'J',
    tone: 1,
    rounds: "Practical rounds in a shared editor, any language: one problem built up in parts (Jane Street's own interview write-up); a connect game on a grid is the most reported shape, one PracHub listing tagged intern technical screen (Nov 2025)",
  },
  citadel: {
    id: 'citadel',
    name: 'Citadel',
    logo: '/logos/company/citadel.svg',
    mark: 'C',
    tone: 2,
    rounds: 'HackerRank OA: two questions in 75 minutes, story wrapped counting and graph tasks (PracHub, Dec 2025, intern or full time not stated); technical rounds with LeetCode medium to hard',
  },
  twosigma: {
    id: 'twosigma',
    name: 'Two Sigma',
    logo: '/logos/company/twosigma.svg',
    mark: 'T',
    tone: 4,
    rounds: 'LeetCode style coding in the intern loop: Word Search II named by an intern candidate (Glassdoor, Nov 2024, round not confirmed); other questions here come from PracHub and LeetCode company lists, no level given',
  },
  optiver: {
    id: 'optiver',
    name: 'Optiver',
    logo: '/logos/company/optiver.svg',
    mark: 'O',
    tone: 1,
    rounds: 'Online assessment for intern and new grad SWE (Summer 2027 cycle): one long stateful simulation, the power cell bank, reported 17 times on FastPrep Sep to Nov 2026',
  },
  ramp: {
    id: 'ramp',
    name: 'Ramp',
    logo: '/logos/company/ramp.svg',
    mark: 'R',
    tone: 2,
    rounds: 'Intern loop: recruiter screen, online assessment, 60 minute phone interview on an API task (walk a URL maze by calling an endpoint, code fast); full time phone screens add flight tracker style practical questions',
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    logo: '/logos/company/openai.svg',
    mark: 'O',
    tone: 4,
    rounds: 'No SWE internship: early career hiring is Software Engineer, Applied Emerging Talent (2027, 0 to 1 years); new grad timed assessment of four graph and simulation questions (1point3acres, Oct 2026), then practical multi part coding',
  },
  palantir: {
    id: 'palantir',
    name: 'Palantir',
    logo: '/logos/company/palantir.svg',
    mark: 'P',
    tone: 1,
    rounds: 'FDSE intern: three part HackerRank OA on one scenario (coupon discounts, then stacked caps, then a points budget, about 90 min; PracHub Aug 2026), then a recruiter screen and technical rounds',
  },
}

export const ALL_COMPANY_TAGS: CompanyTag[] = Object.keys(COMPANY_TAGS) as CompanyTag[]

export function companiesOf(problem: Pick<Problem, 'companies'>): CompanyTag[] {
  return problem.companies ?? []
}
