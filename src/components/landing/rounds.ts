/**
 * The eight tracks as the stages of one hiring process, each with a recording
 * of practising it here.
 *
 * `sample` is the problem in the recording. The landing looks its title up in
 * the generated facts, and a slug that ever disappears falls back to the
 * problem list rather than a dead link.
 *
 * `clip` names the files in public/landing, all filmed by
 * scripts/capture_landing.py: <clip>.mp4 and its last picture <clip>.webp, and
 * the same two with -dark for the dark theme.
 */
export interface Round {
  id: string
  name: string
  /** The short name on a tab. */
  chip: string
  here: string
  sample: string
  clip: string
  /** What the clip shows, for anyone who cannot see it. */
  clipLabel: string
}

export const ROUNDS: Round[] = [
  {
    id: 'algorithms',
    name: 'Algorithms',
    chip: 'Algorithms',
    here: 'LeetCode format, with hidden and performance tests on submit.',
    sample: 'microsoft-top-k-frequent',
    clip: 'round-algorithms',
    clipLabel: 'The last lines of a top k frequent solution typed in Python, then run against the sample cases and accepted',
  },
  {
    id: 'simulation',
    name: 'Multi-level simulation',
    chip: 'Simulation',
    here: 'The next level unlocks only when the current one passes.',
    sample: 'in-memory-database',
    clip: 'round-simulation',
    clipLabel: 'Level 1 of an in-memory database submitted and cleared, then level 2 opening with its method stubs added to the same file',
  },
  {
    id: 'javascript',
    name: 'JavaScript fundamentals',
    chip: 'JavaScript',
    here: 'Output quizzes and reimplementations, with the built-ins you rewrite blocked.',
    sample: 'quiz-event-loop-basics',
    clip: 'round-javascript',
    clipLabel: 'An event loop quiz: the printed lines are put in order, then checked against what the code really prints',
  },
  {
    id: 'oop',
    name: 'Classic OOP and patterns',
    chip: 'OOP',
    here: 'The Analysis tab flags god classes, long methods and isinstance chains.',
    sample: 'parking-lot',
    clip: 'round-oop',
    clipLabel: 'A parking lot design analyzed: a design score, and a method that branches on the type of vehicle pointed out as a design smell',
  },
  {
    id: 'integration',
    name: 'Integration',
    chip: 'Integration',
    here: 'The judge counts your calls, so blind retries and duplicate fetches show.',
    sample: 'paginated-directory',
    clip: 'round-integration',
    clipLabel: 'A client for a paged API fails a sample case, gets a check for users it already has, and is accepted',
  },
  {
    id: 'debugging',
    name: 'Debugging, codebase and AI',
    chip: 'Debugging',
    here: 'A README, a file explorer and a terminal that runs pytest.',
    sample: 'debug-cart-totals',
    clip: 'round-debugging',
    clipLabel: 'A debugging exercise: pytest fails in the terminal, a one line fix goes into cart.py, and pytest passes',
  },
  {
    id: 'review',
    name: 'PR review',
    chip: 'PR review',
    here: 'Comment on a real diff, graded against the issues planted in it.',
    sample: 'review-wallet-transfer',
    clip: 'round-review',
    clipLabel: 'A comment left on a line of a pull request and rated critical, then the review submitted and graded against the planted issues',
  },
  {
    id: 'design',
    name: 'System design',
    chip: 'System design',
    here: 'An Excalidraw board, follow-ups on demand and a rubric to check against.',
    sample: 'design-url-shortener',
    clip: 'round-design',
    clipLabel: 'Four boxes and their arrows drawn on the whiteboard, then the first section of the answer typed',
  },
]
