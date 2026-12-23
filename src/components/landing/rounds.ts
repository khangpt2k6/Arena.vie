import type { OwlMood } from '../Owl'

/**
 * The fight card: the eight tracks as the rounds a real loop runs.
 *
 * Each round says two things, in this order: what that interview looks like
 * when a company runs it, and what practising it here looks like. Both are
 * kept to claims the app can back. Anything about the real round is the
 * shape candidates describe, never a promise about a specific company.
 *
 * `sample` is a real slug. The landing looks it up in the registry for the
 * title, and a slug that ever disappears falls back to the problem list
 * rather than a dead link. `media` is that same page in public/landing,
 * captured by scripts/capture_landing.py: a short recording where the round
 * is something you do (type, run, review), a still where one frame says it.
 */
export interface Round {
  id: string
  name: string
  /** The short name on a mobile chip. */
  chip: string
  languages: string
  mood: OwlMood
  /** Alt text for the owl when it reacts. */
  moodLabel: string
  real: string
  here: string
  sample: string
  media: { kind: 'video' | 'image'; name: string }
  /** What the clip or screenshot shows, for anyone who cannot see it. */
  mediaLabel: string
}

export const ROUNDS: Round[] = [
  {
    id: 'algorithms',
    name: 'Algorithms',
    chip: 'Algorithms',
    languages: 'Python, JavaScript',
    mood: 'laptop',
    moodLabel: 'The owl typing at a laptop',
    real: 'A LeetCode-style problem in a shared editor, usually medium difficulty with a follow-up, and the interviewer expects code that runs.',
    here: 'LeetCode format, with hidden and performance tests on submit.',
    sample: 'microsoft-top-k-frequent',
    media: { kind: 'video', name: 'round-algorithms' },
    mediaLabel: 'A top k frequent solution typed in JavaScript, run against the samples, and accepted with 3 of 3 passing',
  },
  {
    id: 'simulation',
    name: 'Multi-level simulation',
    chip: 'Simulation',
    languages: 'Python',
    mood: 'fire',
    moodLabel: 'The owl, energized',
    real: 'One scenario that grows level by level against a timer, the format of CodeSignal-style industry coding assessments.',
    here: 'The next level unlocks only when the current one passes.',
    sample: 'in-memory-database',
    media: { kind: 'video', name: 'round-simulation' },
    mediaLabel: 'Level 1 of an in-memory database submitted and cleared, then level 2 opening in the same file',
  },
  {
    id: 'javascript',
    name: 'JavaScript fundamentals',
    chip: 'JavaScript',
    languages: 'JavaScript',
    mood: 'thinking',
    moodLabel: 'The owl, puzzling over a question',
    real: 'Frontend interviews ask you to predict what code prints and to reimplement language features: this, bind, closures, prototypes, promises.',
    here: 'Output quizzes and reimplementations, with the built-ins you rewrite blocked.',
    sample: 'js-tagged-logger',
    media: { kind: 'image', name: 'round-javascript' },
    mediaLabel: 'A JavaScript exercise on closures, prototypes and bind, with every sample case accepted',
  },
  {
    id: 'oop',
    name: 'Classic OOP and patterns',
    chip: 'OOP',
    languages: 'Python',
    mood: 'checklist',
    moodLabel: 'The owl ticking off a checklist',
    real: 'Design a parking lot or a rate limiter in one sitting, then justify your class design when the interviewer challenges it.',
    here: 'The Analysis tab flags god classes, long methods and isinstance chains.',
    sample: 'parking-lot',
    media: { kind: 'image', name: 'round-oop' },
    mediaLabel: 'A parking lot design with the Analysis tab open: a design score, class and method counts, and a check for design smells',
  },
  {
    id: 'integration',
    name: 'Integration',
    chip: 'Integration',
    languages: 'Python, JavaScript',
    mood: 'surprised',
    moodLabel: 'The owl, startled',
    real: 'Your code has to work with something you do not control: an HTTP client, a flaky API, a message log.',
    here: 'The judge counts your calls, so blind retries and duplicate fetches show.',
    sample: 'paginated-directory',
    media: { kind: 'image', name: 'round-integration' },
    mediaLabel: 'An integration problem that pages through an API client, with every sample case accepted',
  },
  {
    id: 'debugging',
    name: 'Debugging, codebase and AI',
    chip: 'Debugging',
    languages: 'Python',
    mood: 'sweat',
    moodLabel: 'The owl sweating at a laptop',
    real: 'A small repository you have never seen and a failing test. Some interview processes also provide an AI assistant.',
    here: 'A README, a file explorer and a terminal that runs pytest.',
    sample: 'debug-cart-totals',
    media: { kind: 'video', name: 'round-debugging' },
    mediaLabel: 'A debugging exercise: pytest fails in the terminal, a one line fix goes into cart.py, and pytest passes',
  },
  {
    id: 'review',
    name: 'PR review',
    chip: 'PR review',
    languages: 'No code to write',
    mood: 'search',
    moodLabel: 'The owl with a magnifying glass',
    real: 'Someone else wrote the pull request. Your task is to find what is wrong with it before it ships.',
    here: 'Comment on a real diff, graded against the issues planted in it.',
    sample: 'review-wallet-transfer',
    media: { kind: 'video', name: 'round-review' },
    mediaLabel: 'A line comment left on a pull request diff, rated critical, then the review submitted and graded against the planted issues',
  },
  {
    id: 'design',
    name: 'System design',
    chip: 'System design',
    languages: 'Whiteboard',
    mood: 'idea',
    moodLabel: 'The owl with a light bulb',
    real: 'Requirements in a shared document, 45 to 60 minutes, a whiteboard, and follow-up questions that arrive one at a time.',
    here: 'An Excalidraw board, follow-ups on demand and a rubric to check against.',
    sample: 'design-url-shortener',
    media: { kind: 'video', name: 'round-design' },
    mediaLabel: 'Two boxes and an arrow drawn on the whiteboard, then the first section of the answer typed while the clock runs',
  },
]
