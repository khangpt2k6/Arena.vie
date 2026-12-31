import { getCard } from '../problems/catalog'

/**
 * How to work the round on screen, in five steps, and whether the tour of it
 * is open. Only the navbar button opens it.
 *
 * Each kind of round has its own steps, in the order its page is used.
 */

export interface Tour {
  title: string
  steps: { title: string; body: string }[]
}

const RUN_PYTEST = {
  title: 'Run pytest',
  body: 'Press Run tests before you change anything, so you know what already fails.',
}

const SUBMIT = {
  title: 'Submit',
  body: 'This runs the hidden tests too. Fix what fails and submit again.',
}

const AI_ROUND: Tour = {
  title: 'How an AI round works',
  steps: [
    { title: 'Read the README', body: 'It holds the task, the rules and the stages. Read it before your first prompt.' },
    RUN_PYTEST,
    { title: 'Ask the assistant', body: 'One small change at a time. Read every diff before you accept it.' },
    SUBMIT,
    { title: 'Review the round', body: 'Every edit you accepted or turned down, checked against the hidden tests.' },
  ],
}

const REPOSITORY: Tour = {
  title: 'How a repository round works',
  steps: [
    { title: 'Read the README', body: 'It says what the code is for and what you are asked to change.' },
    RUN_PYTEST,
    { title: 'Make a small change', body: 'Start from a failing test, find the cause, and touch as little as you can.' },
    SUBMIT,
    { title: 'Review the round', body: 'How the hidden tests moved with each change you made.' },
  ],
}

const REVIEW: Tour = {
  title: 'How a PR review works',
  steps: [
    { title: 'Read the description', body: 'It says what the change is meant to do. Check the code against it.' },
    { title: 'Read the whole diff', body: 'Open the unchanged lines when a change leans on code you cannot see.' },
    { title: 'Comment on a line', body: 'Press a line number on the new side. Say what breaks, then rate how bad it is.' },
    { title: 'Submit the review', body: 'Catch every critical issue. Comments on lines with nothing wrong can cost points.' },
    { title: 'See what you missed', body: 'Each missed issue opens under its line, with the reason it matters.' },
  ],
}

const DESIGN: Tour = {
  title: 'How a design round works',
  steps: [
    { title: 'Settle the scope', body: 'Read the requirements. Decide who uses it, how much, and what you leave out.' },
    { title: 'Draw it', body: 'Put the parts and the arrows on the diagram.' },
    { title: 'Write each stage', body: 'The Answer tab has them in the order an interviewer expects.' },
    { title: 'Take the follow-ups', body: 'Ask for one at a time and say what it changes.' },
    { title: 'Check the rubric', body: 'Tick only what your answer says, then read the reference.' },
  ],
}

const QUIZ: Tour = {
  title: 'How an output quiz works',
  steps: [
    { title: 'Read the snippet', body: 'Nothing runs here. Look for scope, hoisting and what is async.' },
    { title: 'Work out the order', body: 'Plain code first, then promises, then timers.' },
    { title: 'Type the output', body: 'One line per log, in order.' },
    { title: 'Submit', body: 'Your lines are compared with a real run.' },
    { title: 'Read why', body: 'A right answer opens the explanation. After two wrong ones you can reveal it.' },
  ],
}

const QUEUE: Tour = {
  title: 'How the merge queue works',
  steps: [
    { title: 'Read what was asked', body: 'The change should do that, and nothing it was not asked for.' },
    { title: 'Read the diff', body: 'The tests pass on every one. More than half still hide a bug.' },
    { title: 'Merge it or send it back', body: 'Press M or R. To send one back, point at the line that is wrong.' },
    { title: 'Watch the proof', body: 'One call runs on the changed code and shows whether it holds.' },
    { title: 'Get a rating', body: 'It shows after five answers, and the next pull requests follow it.' },
  ],
}

const LOOP: Tour = {
  title: 'How an interview loop works',
  steps: [
    { title: 'Pick a company', body: 'Its rounds are drawn to one time scale, with the sources under them.' },
    { title: 'Set your day', body: 'The problem list then says how far off it is and what to solve next.' },
    { title: 'Practice a round', body: 'Each one lists the problems that fit it.' },
    { title: 'Run the loop', body: 'You get one problem a round, on a clock that does not stop.' },
    { title: 'Read the debrief', body: 'What you solved in each round and when. Recorded answers can be played back.' },
  ],
}

/**
 * The steps are not invented here. Every editorial is laid out in the same
 * order, so this teaches the spine and each solution page is one worked
 * instance of it. Change one and the other goes stale.
 */
const PROBLEM: Tour = {
  title: 'How to work a problem',
  steps: [
    { title: 'Clarify first', body: 'Ask about duplicates, refused calls and ordering before you code.' },
    {
      title: 'Name the pieces',
      body: 'The data shape for a function, the nouns for a class. Pick the structure that answers fastest.',
    },
    { title: 'Signatures, then bodies', body: 'Lock return values, including failures, before writing logic.' },
    { title: 'Complexity per method', body: 'State time and space per function or method, before you are asked.' },
    { title: 'Have follow-ups ready', body: 'Be ready for "now suppose". Describing the change is enough.' },
  ],
}

/** The tour for the page it is opened on. */
export function tourFor(pathname: string): Tour {
  const problem = getCard(/^\/problem\/([^/]+)/.exec(pathname)?.[1] ?? '')
  if (/^\/queue/.test(pathname)) return QUEUE
  if (/^\/loops?(\/|$)/.test(pathname)) return LOOP
  if (problem?.kind === 'review') return REVIEW
  if (problem?.kind === 'design') return DESIGN
  if (problem?.kind === 'quiz') return QUIZ
  if (problem?.kind === 'workspace') return problem.category === 'ai' ? AI_ROUND : REPOSITORY
  return PROBLEM
}

/* ---------- the store ---------- */

let open = false
const listeners = new Set<() => void>()

function announce(): void {
  for (const listener of listeners) listener()
}

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function isOpen(): boolean {
  return open
}

export function openWalkthrough(): void {
  if (open) return
  open = true
  announce()
}

export function closeWalkthrough(): void {
  if (!open) return
  open = false
  announce()
}
