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
    rounds: 'Recruiter screen, then one to three 30 to 45 minute rounds with a resume deep dive; 2026 US intern rounds lean to live object oriented design (booking, parking lot) with questions on every few lines, next to LeetCode easy/medium; India loops add a HackerRank OA with DSA, SQL and prompt engineering',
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
}

export const ALL_COMPANY_TAGS: CompanyTag[] = Object.keys(COMPANY_TAGS) as CompanyTag[]

/** How likely a tagged problem is to come up in that company's SWE intern loop. */
export type InternTier = 'likely' | 'possible' | 'unlikely'

export interface InternPick {
  slug: string
  tier: InternTier
  /** The evidence, for the tier's tooltip. */
  why: string
}

/**
 * A company's tagged problems, most likely in an intern loop first.
 *
 * A ranking and three tiers rather than percentages: the evidence is a few
 * dozen self reported interviews, mostly for full time roles, and a number
 * like 34% would claim a precision nobody has. Likely means an intern report
 * names the question. Possible means a LeetCode style round the intern loop
 * also runs, reported at another level or with no level. Unlikely means an
 * object oriented classic, reported from SDE-1 up, since no US intern report
 * mentions LLD. Inside a tier, more and more recent reports rank higher.
 * The research behind it is in the Rippling question bank, October 2026.
 */
export const INTERN_RANKING: Partial<Record<CompanyTag, InternPick[]>> = {
  rippling: [
    { slug: 'rippling-median-salary', tier: 'likely', why: 'Intern reports Jul 2025 and Oct 2026, plus intern Glassdoor and 1point3acres posts: the median of two sorted lists, often as salary strings' },
    { slug: 'rippling-parentheses-depth', tier: 'likely', why: 'SF intern Oct 2025, also an SDE-1 campus round Dec 2024' },
    { slug: 'rippling-document-words', tier: 'likely', why: 'Intern campus report Aug 2026: count words, then the most frequent and top k' },
    { slug: 'rippling-common-ancestors', tier: 'likely', why: 'Intern phone screen Dec 2025 (a thin PracHub report)' },
    { slug: 'rippling-org-chart-height', tier: 'likely', why: 'A 2026 intern report of tree height by DFS in parts, probably this one; also an SDE-1 onsite Aug 2025' },
    { slug: 'rippling-network-infection', tier: 'possible', why: 'A graph round with DFS and union find, the shape of a 2023 SF intern report; one InterviewDB phone screen Oct 2026, statement reconstructed' },
    { slug: 'rippling-task-list', tier: 'possible', why: 'The most reported question of 2026 (about 6 reports), full time phone screens, but plain sorting and nesting' },
    { slug: 'rippling-robot-smallest-string', tier: 'possible', why: 'A HackerRank OA question Jan 2025, role not stated' },
    { slug: 'rippling-tree-diameter', tier: 'possible', why: 'SDE-1 OA Dec 2024 and Jan 2025; interns take a HackerRank OA as well' },
    { slug: 'rippling-alien-dictionary', tier: 'possible', why: 'On InterviewDB as an onsite coding question (3 reports, undated, no level)' },
    { slug: 'rippling-hand-ranking', tier: 'possible', why: 'About 9 reports Oct 2025 to Oct 2026, all full time phone screens and onsites' },
    { slug: 'rippling-snapshot-map', tier: 'possible', why: 'InterviewDB, 2 reports, last Sep 2026, no level; statement reconstructed' },
    { slug: 'rippling-currency-exchange', tier: 'possible', why: 'A senior loop Jun 2024 and InterviewDB Jun 2026, no intern report' },
    { slug: 'rippling-logger-handlers', tier: 'unlikely', why: '5 reports Apr to Aug 2026, full time phone screens' },
    { slug: 'rippling-kv-transactions', tier: 'unlikely', why: 'SWE II phone screens 2024 to 2025' },
    { slug: 'rippling-delivery-cost', tier: 'unlikely', why: 'The most reported Rippling question overall, but SDE-2 and senior' },
    { slug: 'rippling-music-analytics', tier: 'unlikely', why: 'SDE-2 and L6, 2024 to 2025' },
    { slug: 'rippling-expense-rules', tier: 'unlikely', why: 'SDE-2 and L7, 2025' },
    { slug: 'rippling-article-votes', tier: 'unlikely', why: 'SDE-2 and senior, 2025 to 2026' },
    { slug: 'rippling-spreadsheet', tier: 'unlikely', why: 'SDE-2 and L6, 2024 to 2025' },
    { slug: 'rippling-access-manager', tier: 'unlikely', why: 'SDE-1 LLD rounds Aug 2025 to Feb 2026' },
  ],
  microsoft: [
    { slug: 'microsoft-string-decompression', tier: 'likely', why: 'Azure intern final, Nov 2026: the most recent intern report, prompt shared by the candidate' },
    { slug: 'microsoft-valid-parentheses', tier: 'likely', why: 'Three US intern finals 2024 to 2025 plus two Israel variants, #2 on the 30 day LeetCode list' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'likely', why: 'US intern finals Nov and Dec 2024 ("LRU cache level design"), and the 2026 Azure Storage loop asked LRU with TTL' },
    { slug: 'microsoft-linked-list', tier: 'likely', why: 'The most consistent intern topic: build a linked list from scratch (Redmond Sep 2025, Aug 2026), reverse it (many reports)' },
    { slug: 'microsoft-number-of-islands', tier: 'likely', why: 'Redmond intern finals Jan 2024, Apr 2024, Oct 2025' },
    { slug: 'microsoft-course-schedule', tier: 'likely', why: 'Redmond intern final Jul 2025, Dublin "server scheduling" Nov 2025, racer order India Sep 2026' },
    { slug: 'microsoft-merge-intervals', tier: 'likely', why: 'Redmond intern finals Sep and Dec 2024, 1point3acres Aug 2026' },
    { slug: 'microsoft-top-k-frequent', tier: 'likely', why: 'Redmond intern Oct 2025; most frequent word in a stream, Redmond intern Oct 2024 (offer)' },
    { slug: 'microsoft-longest-substring', tier: 'likely', why: 'Redmond intern Oct 2025, Hyderabad 2025' },
    { slug: 'microsoft-network-delay', tier: 'likely', why: 'Redmond intern Oct 2025: implement Dijkstra' },
    { slug: 'microsoft-stock-trading', tier: 'likely', why: 'Redmond intern Oct 2025; Dublin intern Nov 2024 got all three versions in 30 minutes' },
    { slug: 'microsoft-stream-stats', tier: 'likely', why: 'Redmond intern Sep 2025: median, mean and mode of an infinite stream' },
    { slug: 'microsoft-external-sort', tier: 'likely', why: 'Redmond intern Jul 2026: sort data that does not fit in memory' },
    { slug: 'microsoft-binary-tree', tier: 'likely', why: 'Diameter and next right pointers II in a 2018 Azure Storage heavy intern loop, zigzag (Redmond Mar 2026), validate BST (Seattle Dec 2025)' },
    { slug: 'microsoft-event-cooldown', tier: 'possible', why: 'Summer 2026 intern loop in India, Oct 2025; statement reconstructed' },
    { slug: 'microsoft-set-all', tier: 'possible', why: 'Four Israel intern reports 2025 to 2026, none in the US' },
    { slug: 'microsoft-file-system', tier: 'possible', why: 'Azure Storage Principal Engineer round 2026 ("this is the Storage org"), a senior loop' },
    { slug: 'microsoft-block-allocator', tier: 'possible', why: '1point3acres memory allocator May 2026 and the free-block bitmap probe in the 2026 Azure Storage loop' },
    { slug: 'rippling-snapshot-map', tier: 'possible', why: '1point3acres kv-store-with-snapshot Mar 2026, no level' },
    { slug: 'microsoft-blob-store', tier: 'unlikely', why: 'Not a reported question: Azure Blob semantics (blocks, ETags, leases) to talk storage with an Azure Storage team' },
  ],
  ziprecruiter: [
    { slug: 'in-memory-database', tier: 'likely', why: 'SWE intern OA Jan 2026 (1point3acres): a four stage key-field-value store with scans and TTL; its fourth stage was historical reads, not backup' },
    { slug: 'ziprecruiter-restaurant-votes', tier: 'likely', why: 'Phone screen Oct 2025 (LeetCode Discuss), SWE phone screen Nov 2025, onsite Feb 2026 (PracHub); an intern screen Mar 2025 was a progressive CodeSignal task of this kind' },
    { slug: 'banking-system', tier: 'likely', why: 'The ICF OA from Oct 2025 to Oct 2026 (1point3acres, Glassdoor), full time reports, same OA platform interns get' },
    { slug: 'ziprecruiter-max-fish-caught', tier: 'possible', why: 'The one question on the 1point3acres ZipRecruiter list marked intern; undated, statement reconstructed from a summary' },
    { slug: 'ziprecruiter-highest-average-grade', tier: 'possible', why: 'Four question OA, Glassdoor Oct 2023 and the 1point3acres list; the older OA format' },
    { slug: 'ziprecruiter-common-path-suffix', tier: 'unlikely', why: 'OA screenshot Jan 2023, role not given; the OA format has since changed' },
    { slug: 'ziprecruiter-lamps-control-points', tier: 'unlikely', why: '1point3acres list, undated, no level; reconstructed from the sample; older GCA format' },
  ],
  doordash: [
    { slug: 'doordash-increasing-path', tier: 'likely', why: 'Named by a Canada intern (offer) on Glassdoor Oct 2023; also an E4 phone screen May 2025 with a return-the-path follow-up' },
    { slug: 'doordash-closest-dashmart', tier: 'possible', why: 'The most reported LeetCode style question of 2025 to 2026: about 7 phone screen reports, E4 and senior, plus InterviewDB (6) and 1point3acres' },
    { slug: 'doordash-delivery-speed', tier: 'possible', why: 'Two intern loops (Oct 2024, Sep 2025) had an unnamed binary search question; this one is reported for new grad 2024 and SWE onsites May and Aug 2026' },
    { slug: 'doordash-dasher-pay', tier: 'possible', why: 'The most reported Code Craft prompt (InterviewDB 34, Nov 2025 to Oct 2026), E3 and up; 2026 intern loops run a practical codebase round whose prompt is not published' },
    { slug: 'doordash-max-calories', tier: 'possible', why: 'Three phone screens Feb 2024, Apr 2025, Oct 2025, no level given or E4; an SF intern Jan 2024 reported a dp question' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'A NY intern (offer, Aug 2026) had an unnamed sliding window question in the LeetCode round' },
    { slug: 'microsoft-number-of-islands', tier: 'possible', why: 'E4 tech screen May 2025: dasher availability areas, number of islands style' },
    { slug: 'rippling-network-infection', tier: 'possible', why: 'Phone screen Dec 2025, level not given: build a tree adjacency map, then the time to flood it from one node' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'E4 phone screen Apr 2025: an LRU cache of dasher to last delivery where only put refreshes an entry' },
  ],
  persona: [
    { slug: 'persona-file-downloader', tier: 'likely', why: 'Internship online test Sep 2023 (1point3acres, title and summary only): a file downloader with a chunk size and data intervals; statement reconstructed' },
    { slug: 'microsoft-merge-intervals', tier: 'likely', why: 'Summer 2022 intern HackerRank OA (interval merging, 2 reports) and phone screen (interval coverage), 1point3acres Aug to Sep 2021' },
    { slug: 'servicenow-coin-change', tier: 'likely', why: 'Coin change or an unbounded knapsack variant in the Summer 2022 intern OA and phone screen (3 reports, 2021); none since' },
    { slug: 'persona-go-links', tier: 'possible', why: 'The newest screen: 60 minute AI-enabled CodeSignal practical, Sep to Oct 2026 (PracHub, 1point3acres), full time Software Engineer' },
    { slug: 'file-hosting-service', tier: 'possible', why: 'Cloud storage multi-level OA May 2024 and Sep 2025, progressive file system OA Jul 2026 (1point3acres), full time' },
    { slug: 'in-memory-database', tier: 'possible', why: 'Versioned key-value store OA with prefix scans and TTL (PracHub Apr 2026), Software Engineer, no level' },
    { slug: 'persona-billing-cycle', tier: 'possible', why: 'Research Scientist coding interview Oct 2025 (Glassdoor, one line); a practical round, statement reconstructed' },
  ],
  google: [
    { slug: 'google-unit-knapsack', tier: 'likely', why: 'Summer 2027 SWE intern technical screen, Oct 2026 (PracHub, 1point3acres): unit weight knapsack, greedy then quickselect' },
    { slug: 'google-leaf-cut', tier: 'likely', why: 'SWE intern round 1, two LeetCode Discuss posts Aug 2026, plus a 1point3acres phone screen entry Sep 2026' },
    { slug: 'google-meeting-rooms', tier: 'likely', why: 'Intern phone screen Feb 2026 (1point3acres) and an intern-tagged PracHub entry Apr 2026; the most reported coding entry in the 1point3acres bank (17, all levels)' },
    { slug: 'microsoft-number-of-islands', tier: 'likely', why: 'Intern phone screen Apr 2026 (1point3acres summary, PracHub intern entry), with a count-the-ways-to-spell GOOGLE part' },
    { slug: 'google-word-ladder', tier: 'likely', why: 'SDE intern virtual onsite round 1, Mar 2026 (LeetCode Discuss): fewest one-letter changes, then the path' },
    { slug: 'google-non-decreasing-run', tier: 'likely', why: 'Summer 2026 SDE intern video round, Oct 2025 (1point3acres replies): change one number; 3 bank reports to Oct 2026' },
    { slug: 'rippling-currency-exchange', tier: 'likely', why: 'SWE intern phone screen Oct 2025 (1point3acres summary): best exchange rate over a graph of rates' },
    { slug: 'microsoft-course-schedule', tier: 'possible', why: 'An Oct 2025 intern round pointed to LeetCode 2050 (order with durations); bank lists course schedule variants, 5 reports, no level' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: 'Intern phone screen Oct 2024 (1point3acres summary): interval scheduling with blocked intervals, older and thin' },
  ],
  intuit: [
    { slug: 'intuit-dungeon-game', tier: 'likely', why: 'India campus intern OA on Glider, Jul and Sep 2026 (two LeetCode posts)' },
    { slug: 'rippling-alien-dictionary', tier: 'likely', why: 'Same 2026 intern OA; Intuit returns "INVALID" instead of an empty string' },
    { slug: 'microsoft-stream-stats', tier: 'likely', why: 'Same 2026 intern OA: median of a data stream (level 2)' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'likely', why: 'India campus intern round 2, Sep 2026: LRU cache from scratch (level 1)' },
    { slug: 'intuit-safest-path', tier: 'possible', why: 'US new grad OA, Mar 2026 (1point3acres summary); the US intern OA in Oct 2026 had two unnamed BFS/DFS questions' },
    { slug: 'intuit-palindrome-cost', tier: 'possible', why: 'SWE 1 OA, LeetCode Feb 2026 and PracHub Oct 2025' },
    { slug: 'microsoft-course-schedule', tier: 'possible', why: 'New grad OA Jan and Feb 2026 (PracHub, 1point3acres): smallest student lineup from a parent array, level 2 on a forest' },
    { slug: 'linkedin-connection-distance', tier: 'possible', why: 'Business degrees of separation, PracHub SWE technical screen 2026 and InterviewDB Sep 2026, no level' },
    { slug: 'microsoft-valid-parentheses', tier: 'possible', why: 'PracHub SWE technical screen 2026 and InterviewDB Mar 2026, no level' },
    { slug: 'intuit-lfu-cache', tier: 'possible', why: 'LRU then LFU in full time phone screens, Jul and Sep 2025' },
  ],
  linkedin: [
    { slug: 'microsoft-number-of-islands', tier: 'likely', why: 'An India intern final named it (Dec 2022), and island variants came up in 9 full time LinkedIn screens and onsites, Sep 2025 to Apr 2026' },
    { slug: 'microsoft-merge-intervals', tier: 'likely', why: 'A US intern technical round, Nov 2022 (an old report); a staff AI coding round used modified merge intervals in Jan 2026' },
    { slug: 'linkedin-phone-words', tier: 'possible', why: 'The most reported LinkedIn coding question of 2025 to 2026: 9 or more full time phone screens, SDE 2 to senior, none intern' },
    { slug: 'linkedin-nested-weight-sum', tier: 'possible', why: 'First on the 30 day tagged list; 7 IC2 phone screens Oct 2025 to Oct 2026, one in the US' },
    { slug: 'linkedin-connection-distance', tier: 'possible', why: '6 full time reports Oct 2025 to Aug 2026, IC2 to senior; BFS on LinkedIn\'s own graph' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'LRU from scratch in a full time phone screen (Feb 2026), and LRU with hit counters in the AI coding round (Sep 2026)' },
    { slug: 'linkedin-word-distance', tier: 'possible', why: 'A senior phone screen in Mar 2026 plus 3 phone screen sources on 1point3acres, Aug to Oct 2026' },
    { slug: 'microsoft-course-schedule', tier: 'possible', why: 'Course Schedule II variants in 3 full time loops, Oct 2025 to Aug 2026' },
    { slug: 'rippling-common-ancestors', tier: 'possible', why: 'The same parent-child pairs question in an SSE screen, Mar 2026; two US interns got the binary tree LCA' },
    { slug: 'hubspot-find-spammer', tier: 'possible', why: 'Find the celebrity in two IC2 onsite rounds, Feb and Mar 2026' },
    { slug: 'decagon-function-exclusive-time', tier: 'possible', why: 'One onsite with 3 years of experience, Oct 2025, and 2 sources on 1point3acres, Nov 2025' },
    { slug: 'linkedin-max-stack', tier: 'unlikely', why: 'A LeetCode Hard class design, 5 reports Nov 2025 to Oct 2026, IC2 to staff and mostly infrastructure; interns get two mediums' },
  ],
  stripe: [
    { slug: 'stripe-shipping-cost', tier: 'likely', why: 'Seattle intern Jan 2026 (round 1, 2 parts), a 1point3acres intern phone screen, and a PracHub SWE technical screen with these three pricing models' },
    { slug: 'stripe-load-balancer', tier: 'likely', why: 'US intern OA Nov 2025 and Bucharest intern technical screen Oct 2025; parts from a five part PracHub OA, Dec 2025' },
    { slug: 'stripe-account-balance', tier: 'likely', why: 'Seattle intern Jan 2026 (round 2, 2 parts) and a PracHub SWE technical screen Nov 2025; level 3 is the move-money question from Aug 2024' },
    { slug: 'stripe-shipping-route', tier: 'likely', why: 'Memphis intern Feb 2025 got the currency form of this string; three 2024 phone screens and InterviewDB Jan 2026 have the shipping form' },
    { slug: 'stripe-merchant-alerts', tier: 'possible', why: 'A three part HackerRank OA, Aug 2026, level not stated; also on PracHub' },
    { slug: 'stripe-invoice-reconciliation', tier: 'possible', why: 'New grad onsite Mar 2026, full time screens Apr and Nov 2025, InterviewDB Oct 2026; no intern report' },
    { slug: 'accept-language', tier: 'possible', why: 'A Stripe phone screen Feb 2024, level not stated, and InterviewDB Header Parsing Aug 2024' },
    { slug: 'rate-limiter', tier: 'unlikely', why: 'One Singapore intern report from 2022; the Arena version is an interface drill, not the practical round' },
  ],
  tesla: [
    { slug: 'tesla-worker-slots', tier: 'likely', why: 'Optimus C++ intern, Sep 2025: let only k workers onto a job at once (a semaphore); a Palo Alto intern got a threading medium in Jan 2026' },
    { slug: 'tesla-balanced-shoes', tier: 'likely', why: 'A Tesla intern OA shared on 1point3acres, Mar 2025: split a line of L and R shoes into the most balanced pieces' },
    { slug: 'microsoft-course-schedule', tier: 'likely', why: 'SWE intern on LeetCode Discuss, Aug 2024: a simpler Course Schedule' },
    { slug: 'microsoft-number-of-islands', tier: 'likely', why: 'SF intern on Glassdoor, Oct 2024: traverse islands to reach a goal in CoderPad (a thin report)' },
    { slug: 'tesla-shortest-bridge', tier: 'possible', why: 'SWE offer on Glassdoor Aug 2026 and a PracHub onsite entry Jun 2026; full time, but the intern islands report fits level 3' },
    { slug: 'rippling-kv-transactions', tier: 'possible', why: '1point3acres bank: KV store with rollback and nested transactions, 2 SWE and MLE phone screens Jun 2025 to Apr 2026' },
    { slug: 'tesla-solar-panel-fit', tier: 'possible', why: 'SWE phone screen on 1point3acres, Oct 2025: first place a panel fits on a 0/1 grid' },
    { slug: 'microsoft-stock-trading', tier: 'possible', why: 'Palo Alto SWE on Glassdoor, Jul 2026: best time to buy and sell stock' },
    { slug: 'meta-basic-calculator', tier: 'possible', why: 'An online screening titled as a Basic Calculator variant, Apr 2025, and a SWE phone screen on 1point3acres, Jul 2025' },
    { slug: 'google-word-ladder', tier: 'possible', why: '1point3acres bank: Word Ladder variants, 2 SWE phone screens Jun to Aug 2025' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: '1point3acres bank: a cache with priority and expiry eviction, SWE phone screen Aug 2025 (a near match)' },
    { slug: 'microsoft-top-k-frequent', tier: 'possible', why: 'A senior Fremont loop, Apr 2024: Top K Frequent in two onsite rounds' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'A senior Fremont loop, Apr 2024: the phone screen question' },
  ],
  amazon: [
    { slug: 'amazon-autocomplete', tier: 'likely', why: 'US intern final, Seattle, Feb 2025 (offer): a trie with find for autocomplete' },
    { slug: 'amazon-server-power', tier: 'likely', why: 'Intern OA coding question in three 2026 reports (Jul to Sep), the same example each time' },
    { slug: 'microsoft-number-of-islands', tier: 'likely', why: 'Two intern technical rounds Oct 2026: delivery partners for connected houses on a grid' },
    { slug: 'amazon-task-cooldown', tier: 'likely', why: 'Two intern rounds in 2026: minimum length with a cooldown (LC 621), and Reorganize String (LC 767)' },
    { slug: 'amazon-bought-together', tier: 'likely', why: 'Intern OA Feb 2026 (most frequent item pair) and an intern final Feb 2026 (most purchased items)' },
    { slug: 'amazon-flash-sale', tier: 'likely', why: 'Intern OA question 1, Mar 2026' },
    { slug: 'microsoft-valid-parentheses', tier: 'likely', why: 'US intern final, Arlington, Feb 2024 (offer), with a stack from two queues as follow-up' },
    { slug: 'microsoft-linked-list', tier: 'likely', why: 'US intern final, Seattle, Jan 2024: reverse a linked list after two tree traversals' },
    { slug: 'google-meeting-rooms', tier: 'likely', why: 'Intern round Sep 2026: minimum machines for jobs with start and end times (LC 253)' },
    { slug: 'microsoft-course-schedule', tier: 'likely', why: 'Intern interview Mar 2026 that turned out to be a topological sort' },
    { slug: 'decagon-csat-tracker', tier: 'possible', why: 'US intern final, Seattle, May 2024: running average over a fixed size window; the CSAT levels go further' },
    { slug: 'gemini-currency-converter', tier: 'possible', why: 'Intern final in Haifa, Feb 2026: unit conversion over a graph (LC 399 shape, level 2)' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: '6 month intern round, Oct 2024' },
    { slug: 'microsoft-top-k-frequent', tier: 'possible', why: 'India intern round, Jul 2024 (top K elements)' },
  ],
  mongodb: [
    { slug: 'mongodb-valid-sudoku', tier: 'likely', why: 'NY intern Karat screen, review Apr 2025: check a Sudoku board, then its time complexity' },
    { slug: 'mongodb-avoid-flood', tier: 'likely', why: 'India on-campus intern DSA round, Sep 2026 (LeetCode 1488)' },
    { slug: 'mongodb-array-intersection', tier: 'possible', why: 'A 2021 phone screen and InterviewDB (3 reports, no level); at the top of the MongoDB LeetCode list' },
    { slug: 'mongodb-union-iterator', tier: 'possible', why: 'The most reported MongoDB question of 2026 (LeetCode Discuss, 1point3acres, InterviewDB), all full time; a small class that fits the intern OOP round' },
    { slug: 'mongodb-document-query', tier: 'possible', why: 'Nested JSON key lookup in a senior screen Aug 2026, a predicate tree on a document on PracHub Jul 2026; no intern report' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: 'LeetCode 56 tops the MongoDB three-month LeetCode list; LeetCode 57 at 75% all time' },
    { slug: 'gemini-group-anagrams', tier: 'possible', why: 'NY full time first technical on CoderPad, Jul 2025' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'InterviewDB LRU cache (2 reports) and a hash table with expiring entries (onsite); LeetCode 146 high on the six-month list' },
    { slug: 'rippling-snapshot-map', tier: 'possible', why: 'InterviewDB SnapID, 3 reports, last Apr 2026, no level; LeetCode 1146 on the company list' },
    { slug: 'amazon-autocomplete', tier: 'possible', why: 'LeetCode 208 and 642 on the MongoDB company list, no dated report' },
    { slug: 'microsoft-course-schedule', tier: 'possible', why: 'LeetCode 210 on the MongoDB company list (75%), no dated report' },
    { slug: 'gemini-string-compression', tier: 'possible', why: 'LeetCode 443 on the MongoDB all-time company list, no dated report' },
    { slug: 'time-based-kv-store', tier: 'unlikely', why: 'PracHub senior onsite, Jul 2026' },
    { slug: 'rate-limiter', tier: 'unlikely', why: 'Dublin full time screen with a staff engineer, Mar 2026' },
  ],
  adobe: [
    { slug: 'adobe-unique-cost', tier: 'likely', why: 'NA intern take-home Sep 2026 (InterviewDB): make an array unique when each element has its own cost per +1' },
    { slug: 'adobe-unique-logs', tier: 'likely', why: 'Intern live coding Nov 2025 (InterviewDB), one HackerRank question in 25 minutes' },
    { slug: 'adobe-processing-time', tier: 'likely', why: 'Intern live coding Oct 2025 (InterviewDB): LeetCode 2895' },
    { slug: 'debug-lru-eviction', tier: 'possible', why: 'FY27 intern HackerRank interview with a bug-fix and a code-review question (LeetCode Discuss, Sep 2026); the round type, not this code' },
    { slug: 'debug-task-scheduler', tier: 'possible', why: 'Same FY27 bug-fix report; a second debugging round to practise' },
    { slug: 'adobe-auth-manager', tier: 'possible', why: 'LeetCode 1797, top of the Adobe 30 day LeetCode list (Oct 2026), no level given' },
    { slug: 'microsoft-file-system', tier: 'possible', why: '1point3acres Adobe onsite coding Oct 2026 (mkdir, ls, delete) and a PracHub directory tree question, no level' },
    { slug: 'adobe-rest-day-pay', tier: 'possible', why: 'PracHub Adobe technical screen, updated Aug 2026, level not stated' },
    { slug: 'microsoft-course-schedule', tier: 'possible', why: 'PracHub Adobe task order with prerequisites, linked from its Adobe intern OA guide (Aug 2026)' },
    { slug: 'microsoft-stream-stats', tier: 'possible', why: 'Find Median from Data Stream is on the Adobe 3 and 6 month LeetCode lists (Oct 2026)' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'LRU Cache is on the Adobe 6 month and all time LeetCode lists' },
    { slug: 'microsoft-stock-trading', tier: 'possible', why: 'Best Time to Buy and Sell Stock is on the Adobe 6 month LeetCode list' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'Adobe all time LeetCode list #3; an Oct 2025 US intern had a substring medium' },
    { slug: 'gemini-group-anagrams', tier: 'possible', why: 'Adobe all time LeetCode list #4 and on 1point3acres; a substring plus sorting medium fits the Oct 2025 intern report' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: 'Adobe all time LeetCode list #6, no level' },
  ],
  servicenow: [
    { slug: 'concert-seat-booking', tier: 'likely', why: 'A ServiceNow technical round: design a concert booking system in OOD, coded live with a question on almost every two lines (candidate report found Nov 2026); BookMyShow LLD in an IC2 round Oct 2026; FastPrep tags a movie ticket booking LLD (seat holds that expire, then confirm) for ServiceNow, Oct and Nov 2026' },
    { slug: 'state-vending-machine', tier: 'likely', why: "PracHub's ServiceNow SWE intern 2027 article (Aug 2026): a vending machine OOD prompt in a recent intern loop, no visible test cases; also in PracHub's SWE guide and Glassdoor's internship questions" },
    { slug: 'servicenow-delivery-dispatch', tier: 'likely', why: 'Food delivery LLD (entities, status transitions, assigning partners) in an IC2 round 2026; Domino\'s delivery assignment under a 30 minute limit in an older IC1/IC2 round' },
    { slug: 'servicenow-incident-queue', tier: 'possible', why: "ServiceNow's own product: incident routing to the right team was a Staff design round Feb 2026; this is the intern sized LLD version" },
    { slug: 'servicenow-loan-emi', tier: 'possible', why: "PracHub's ServiceNow SWE guide (Oct 2026): a candidate-reported onsite LLD, loan management with monthly EMIs and advance payment adjustments; no level or date" },
    { slug: 'parking-lot', tier: 'possible', why: 'On campus ASE round 2020 (classes and patterns explained); US interns got LLD instead of DSA in Mar and Aug 2026' },
    { slug: 'meeting-scheduler', tier: 'possible', why: 'IC2 Hyderabad 2023: meeting scheduler with participants and conflicts, tables and API contracts' },
    { slug: 'servicenow-grid-paths', tier: 'likely', why: 'Intern round in India, Aug 2025: a grid minimum path sum DP with two follow-ups; unique paths I and II in an IC3 round, Jul 2025' },
    { slug: 'servicenow-max-sum-deletion', tier: 'likely', why: 'ASE intern loop, India, Aug 2025: a "modified Kadane" round (LeetCode Discuss, same report as the grid DP); FastPrep: the one-deletion version in an IC3 phone screen, Bengaluru, last seen Nov 2026' },
    { slug: 'servicenow-ase-round', tier: 'likely', why: 'All four questions of one ASE technical round (Reddit, Oct 2025): Single Number, Find the Duplicate Number with Floyd, cycle start, zombie grid within k years; Find the Duplicate Number also in an Associate ML Engineer intern round 1, Jan 2026' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'A US intern round Nov 2024 was one sliding window medium (unnamed); LC 3 named in a Hyderabad SWE loop Nov 2024 and #1 on the ServiceNow LeetCode list' },
    { slug: 'meta-kth-largest', tier: 'possible', why: 'Santa Clara intern Nov 2024 (offer): a min heap and sorting question, problem not named' },
    { slug: 'gemini-group-anagrams', tier: 'possible', why: 'A US intern medium on strings and hash maps Nov 2024 (unnamed); anagrams in an ASE OA Nov 2024 and an IC2 round Mar 2025' },
    { slug: 'servicenow-coin-change', tier: 'possible', why: 'Hyderabad SWE loop Nov 2024 (offer); two intern reports mention dynamic programming without naming a problem' },
    { slug: 'servicenow-next-greater', tier: 'possible', why: 'Two IC2 first rounds, Mar and Jun 2025; LC 503 and 739 on the ServiceNow LeetCode list' },
    { slug: 'servicenow-max-min-k', tier: 'possible', why: 'FastPrep: ServiceNow online assessment, last seen Mar 2024, no level; FastPrep calls it an easy greedy, but greedy is wrong and it needs a DP' },
    { slug: 'servicenow-balanced-subsequence', tier: 'possible', why: 'FastPrep: ServiceNow online assessment, last seen Mar 2024, no level; level 1 is its equal-gap text, level 2 the LeetCode 2926 rule' },
    { slug: 'servicenow-trapped-zones', tier: 'possible', why: 'FastPrep: IC2 first round phone screen, last seen Nov 2026 (all groups that reach each other, then the ones you can enter but never leave); Hard for an intern' },
    { slug: 'servicenow-reverse-words', tier: 'possible', why: 'Entry level SWE, Santa Clara, Mar 2025: edit a character array in place in a 45 minute HackerRank round; statement reconstructed' },
    { slug: 'gemini-string-compression', tier: 'possible', why: 'The other in-place character array question for that Mar 2025 report; 87.5% on the ServiceNow list; a String Compression III variant in an IC2 round Jul 2025' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'Santa Clara SWE Jul 2025 (LRU with a doubly linked list) and an IC2 round Oct 2026; LC 146 is 100% on the list' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: 'ASE online assessment, Hyderabad, Nov 2024' },
    { slug: 'servicenow-pacific-atlantic', tier: 'possible', why: 'ASE new grad round 3, Hyderabad, Apr 2024 (offer); 75% on the ServiceNow list' },
    { slug: 'microsoft-valid-parentheses', tier: 'possible', why: 'IC2 loop, Hyderabad, May 2025 (offer); 75% on the list' },
    { slug: 'microsoft-stock-trading', tier: 'possible', why: 'A stock trading variation in an IC2 first round, Aug 2025' },
    { slug: 'meta-valid-palindrome', tier: 'possible', why: 'Palindrome check in an ASE online assessment, Hyderabad, Nov 2024' },
    { slug: 'microsoft-linked-list', tier: 'possible', why: 'ASE Hyderabad Feb 2026: implement a linked list; linked list questions in IC2 rounds 2025 and India intern rounds 2025 to 2026' },
    { slug: 'gemini-net-flow-windows', tier: 'possible', why: 'FastPrep: Subarray Sum Equals K told as a long story in round 2 of an IC3 loop, Bengaluru, last seen Nov 2026' },
    { slug: 'microsoft-external-sort', tier: 'possible', why: "PracHub's ServiceNow SWE guide (Oct 2026): merge N sorted arrays in O(K log N), a candidate-reported onsite prompt (level 1)" },
    { slug: 'quiz-event-loop-basics', tier: 'possible', why: "PracHub's SWE guide asks for the JavaScript event loop (microtasks before macrotasks); the intern 2027 article reports JavaScript questions in a later intern round" },
    { slug: 'quiz-event-loop-nested', tier: 'possible', why: 'Same event loop prompt, with nested promises and timers' },
    { slug: 'microsoft-number-of-islands', tier: 'possible', why: '87.5% on the ServiceNow LeetCode list; no report names it' },
  ],
  decagon: [
    { slug: 'decagon-csat-tracker', tier: 'possible', why: 'The most reported phone screen class: PracHub SWE Apr 2026, 1point3acres full time threads Mar to Oct 2026, InterviewDB 12 reports; no intern report yet' },
    { slug: 'decagon-recipe-cart', tier: 'possible', why: 'Cooking app cart with discounts, undo/redo and versions: PracHub SWE Jul and Sep 2026, five 1point3acres phone screens May to Jul 2026, InterviewDB 8 reports' },
    { slug: 'decagon-function-exclusive-time', tier: 'possible', why: 'InterviewDB "Function Time", 20 phone screen reports through Jun 2026; PracHub tech screen Mar 2026 (LeetCode 636)' },
    { slug: 'decagon-tic-tac-toe-games', tier: 'possible', why: 'Count tic-tac-toe games: AI Engineer and SWE screens Jul 2026, Glassdoor Jun 2026, InterviewDB 6 reports' },
    { slug: 'tic-tac-toe', tier: 'unlikely', why: 'PracHub lists a locked "Design a Tic-Tac-Toe Engine" (Feb 2026), title and overview only' },
    { slug: 'rate-limiter', tier: 'unlikely', why: 'One locked InterviewDB "Rate Limiter" report (Sep 2026), title only' },
  ],
  meta: [
    { slug: 'meta-kth-largest', tier: 'likely', why: 'US intern Dec 2024 (LC 215 with a heap) and London intern Feb 2025 (LC 973); 4 more 1point3acres reports to May 2026' },
    { slug: 'meta-vertical-order', tier: 'likely', why: 'US intern Jan 2025 (right side view); vertical order 7 reports Dec 2025 to Jul 2026, full time' },
    { slug: 'meta-word-abbreviation', tier: 'likely', why: 'One US intern round Dec 2024 was exactly LC 8 and LC 408; LC 408 is #2 on the Meta list' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'likely', why: 'US intern Dec 2024: LC 146, then how to do it with a linked list (level 1 here)' },
    { slug: 'meta-valid-palindrome', tier: 'possible', why: 'LC 680, 6 reports Nov 2025 to Aug 2026, full time; #3 on the Meta list' },
    { slug: 'microsoft-valid-parentheses', tier: 'possible', why: 'Level 3 is LC 1249, #1 on the Meta list; 4 phone screen reports Dec 2025 to Aug 2026' },
    { slug: 'meta-basic-calculator', tier: 'possible', why: 'LC 224 and 227, 4 reports Mar to Sep 2026, full time; #7 on the Meta list' },
    { slug: 'gemini-net-flow-windows', tier: 'possible', why: 'LC 560, 3 reports Mar to Aug 2026, full time; #8 on the Meta list' },
    { slug: 'microsoft-merge-intervals', tier: 'possible', why: 'LC 56 is #17 on the Meta list; an intern got interval list intersections in Jan 2025' },
    { slug: 'rippling-tree-diameter', tier: 'possible', why: 'Tree diameter, 2 reports Apr 2026; Meta usually asks it on a binary tree (LC 543)' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'LC 3 is #9 on the 3 month Meta list; level 3 (LC 76) one phone screen Apr 2026' },
    { slug: 'microsoft-number-of-islands', tier: 'possible', why: 'An API variant of LC 200, one onsite report Aug 2026' },
    { slug: 'microsoft-stock-trading', tier: 'possible', why: 'LC 121, one onsite report May 2026; a round trip flight cost cousin in two phone screens' },
    { slug: 'gemini-group-anagrams', tier: 'possible', why: 'LC 49, one phone screen report May 2026' },
    { slug: 'microsoft-top-k-frequent', tier: 'possible', why: 'LC 347 is #23 on the Meta list; no 2025 or 2026 report' },
    { slug: 'rippling-alien-dictionary', tier: 'possible', why: 'LC 269, 2 reports Mar to Apr 2026, full time, hard' },
    { slug: 'banking-system', tier: 'unlikely', why: 'The full time CodeSignal OA since Jun 2025 (9 reports Feb to May 2026); no intern report' },
    { slug: 'in-memory-database', tier: 'unlikely', why: 'Full time CodeSignal OA, 2 reports May to Sep 2026' },
  ],
  notion: [
    { slug: 'notion-nested-todo-list', tier: 'possible', why: 'Most reported Notion question: InterviewDB 29 reports (last Sep 2026), Glassdoor SF phone screen Aug 2026, 1point3acres Jun 2026; full time, intern rounds are the same practical format' },
    { slug: 'document-editor', tier: 'possible', why: 'Text document with undo and redo: InterviewDB 18 reports (last Sep 2026), four 1point3acres phone screens 2025, PracHub Aug 2025; full time' },
    { slug: 'notion-table-aggregation', tier: 'possible', why: 'Phone screen Jan to Mar 2026 (1point3acres), PracHub Feb 2026, InterviewDB 12 reports (last Oct 2026); full time' },
    { slug: 'notion-page-permissions', tier: 'possible', why: 'Permissions on pages with an enum, 1point3acres phone screen late 2025; InterviewDB 3 reports (Jul 2026); statement reconstructed' },
    { slug: 'notion-top-errors', tier: 'possible', why: 'PracHub SWE onsite Jun 2026, reconstructed from the overview and a community answer' },
    { slug: 'microsoft-stream-stats', tier: 'unlikely', why: 'Sliding window median in one 1point3acres full time phone screen, Oct to Dec 2025' },
  ],
  morganstanley: [
    { slug: 'morganstanley-quick-easies', tier: 'likely', why: 'NY Superday Dec 2024: three LeetCode easy in 40 minutes; Happy Number in a Montreal TSA interview Nov 2024; Minimum Absolute Difference in LA Oct 2025' },
    { slug: 'microsoft-stock-trading', tier: 'likely', why: 'LC 121 is first on the all-time company list; the coding question of a Montreal TSA interview in 2024 (level 1)' },
    { slug: 'morganstanley-two-sum', tier: 'likely', why: 'Two Sum third on the all-time list; 3Sum named in a TSA interview, May 2025 (Glassdoor summary)' },
    { slug: 'gemini-group-anagrams', tier: 'likely', why: 'Hong Kong SWE intern live round, Sep 2025 (Taro); India experienced hire Jan 2026' },
    { slug: 'microsoft-merge-intervals', tier: 'likely', why: 'India Summer Analyst OA in three reports, 2022 to 2024; first on the six month list; no US report' },
    { slug: 'morganstanley-delete-and-earn', tier: 'possible', why: 'Top of the three and six month lists; India 2027 batch OA Apr 2026; House Robber in Code to Give Feb 2025' },
    { slug: 'microsoft-longest-substring', tier: 'possible', why: 'On the three month list; unnamed sliding window questions in India rounds, 2025 and 2026' },
    { slug: 'morganstanley-best-team', tier: 'possible', why: 'LC 1626 and 1964 are second and fifth all time, no dated report: OA practice' },
    { slug: 'microsoft-linked-list', tier: 'possible', why: 'Linked list class and reverse in Glassdoor summaries; a hand-built stack in a 2025 India drive' },
    { slug: 'microsoft-lru-ttl-cache', tier: 'possible', why: 'LC 146 fourteenth all time, no dated report (level 1)' },
    { slug: 'servicenow-next-greater', tier: 'possible', why: 'LC 739 and 503 on the company lists, no dated report' },
    { slug: 'meta-kth-largest', tier: 'possible', why: 'LC 215 on the all-time list, no dated report' },
    { slug: 'rippling-parentheses-depth', tier: 'possible', why: 'Longest Valid Parentheses in a 2022 India intern assessment (level 3)' },
    { slug: 'google-meeting-rooms', tier: 'possible', why: 'LC 253 on the snehasishroy all-time list, no dated report' },
    { slug: 'servicenow-coin-change', tier: 'possible', why: 'One undated Glassdoor summary names Coin Change; LC 518 on the company list' },
    { slug: 'intuit-lfu-cache', tier: 'unlikely', why: 'One new grad round, Jul 2023, India test format' },
    { slug: 'parking-lot', tier: 'unlikely', why: 'Hong Kong analyst OOD question Nov 2024; no US TSA report has OOD' },
  ],
}

/** Where a problem sits in a company's intern ranking, or undefined if it is not ranked. */
export function internPick(company: CompanyTag, slug: string): (InternPick & { rank: number }) | undefined {
  const ranking = INTERN_RANKING[company]
  const rank = ranking?.findIndex((pick) => pick.slug === slug) ?? -1
  return ranking && rank >= 0 ? { ...ranking[rank], rank } : undefined
}

export function companiesOf(problem: Problem): CompanyTag[] {
  return problem.companies ?? []
}
