/**
 * The five steps a solution page walks, and whether the walkthrough is open.
 *
 * The steps are not invented here. Every editorial in this app is laid out in
 * the same order, so the walkthrough teaches the spine and each solution page
 * is one worked instance of it. Change one and the other goes stale.
 *
 * Shown once, on a first visit, then reachable from the navbar. The flag lives
 * under its own localStorage key for the same reason the theme does: it is
 * read on the first render, before anything parses the `oop-arena.v1` blob.
 */

export const INTRO_KEY = 'oop-arena.intro'

export interface Step {
  title: string
  /** Where this step lands on a solution page, so the two stay connected. */
  section: string
  body: string
}

export const STEPS: Step[] = [
  {
    title: 'Clarify before you write anything',
    section: 'Clarify before you write anything',
    body:
      'The statement leaves things open on purpose. Ask what happens when the same key arrives twice, what a refused call returns, whether order is part of the promise. Two minutes here saves a rewrite, and an interviewer is listening for the questions at least as hard as for the code.',
  },
  {
    title: 'Name the entities and who owns what',
    section: 'Entities and who owns what',
    body:
      'Pull the nouns out of the statement. Give each one the state only it should touch and the questions only it can answer. Most wrong designs are a correct list of methods hung on the wrong object.',
  },
  {
    title: 'Write the signatures, then the bodies',
    section: 'The thinking process, in order',
    body:
      'Lock the contract first: what each method returns, and what it returns when it fails. Fill in the logic after. A return type decided halfway through forces a rewrite of everything that already called it.',
  },
  {
    title: 'Give the complexity per method',
    section: 'Complexity',
    body:
      'Not one number for the whole class. A lookup can be O(1) while the method next to it returns every key and cannot beat O(n). Name the method, name the cost, name the trade you would make if the balance changed.',
  },
  {
    title: 'Have the follow-up ready',
    section: 'Follow-ups the interviewer will reach for',
    body:
      'The code is half of it. The other half is "now suppose", and the answer is usually a decomposition you can describe without writing. Every solution page ends with the follow-ups that problem attracts.',
  },
]

/* ---------- the store ---------- */

function seen(): boolean {
  try {
    return localStorage.getItem(INTRO_KEY) === 'seen'
  } catch {
    // Site data blocked. Treat it as seen rather than reopening every visit.
    return true
  }
}

function remember(): void {
  try {
    localStorage.setItem(INTRO_KEY, 'seen')
  } catch {
    // Nothing to do. It stays closed for this page either way.
  }
}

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
  remember()
  announce()
}

/** Opens it the first time somebody lands here, and never again after that. */
export function openIfUnseen(): void {
  if (!seen()) openWalkthrough()
}
