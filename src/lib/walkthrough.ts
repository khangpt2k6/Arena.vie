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
    title: 'Clarify first',
    section: 'Clarify before you write anything',
    body: 'Ask about duplicates, refused calls and ordering before you code.',
  },
  {
    title: 'Name the pieces',
    section: 'Entities and who owns what',
    body: 'The data shape for a function, the nouns for a class. Pick the structure that answers fastest.',
  },
  {
    title: 'Signatures, then bodies',
    section: 'The thinking process, in order',
    body: 'Lock return values, including failures, before writing logic.',
  },
  {
    title: 'Complexity per method',
    section: 'Complexity',
    body: 'State time and space per function or method, before you are asked.',
  },
  {
    title: 'Have follow-ups ready',
    section: 'Follow-ups the interviewer will reach for',
    body: 'Be ready for "now suppose". Describing the change is enough.',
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
