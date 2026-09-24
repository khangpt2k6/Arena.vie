/**
 * What an interviewer is marking during an object design hour, and how much of
 * the mark each part carries.
 *
 * The five dimensions are the five walkthrough steps seen from the other side
 * of the table. That pairing is the point: the steps say what to do, this says
 * what it buys you, so a reader can spend their preparation where the marks
 * are rather than where the typing is.
 *
 * The shares add to 100 and are a weighting, not a forecast. They say where a
 * panel's attention goes when the debrief is written. They say nothing about
 * whether an offer follows, because that turns on the level you are hired at,
 * the rest of the loop and who else sat the same week. Any copy that renders
 * these numbers has to keep saying so.
 *
 * Minutes are tracked separately from shares, and they disagree on purpose.
 * Clarifying is five minutes of the slot and fifteen percent of the mark. The
 * rate is the lesson, so the page shows both bars against each other.
 *
 * The colours are the four categorical accents plus brand, and which row gets
 * which is decided by one collision. Brand and accent-3 are both amber once the
 * dark theme lifts them, near enough that a reader taking in the strip at a
 * glance cannot separate them. Keeping them apart in the order was not enough,
 * because the stacked list underneath is scanned top to bottom.
 *
 * So the two amber values go to the two rows that carry the same number. They
 * are clarifying and complexity, fifteen each, and confusing one for the other
 * costs the reader nothing: the proportion they walk away with is right either
 * way. The three rows a reader has to tell apart, thirty and the two twenties,
 * get blue, violet and slate, which are distinct in both themes.
 */

/**
 * A union rather than a string, so anything keyed by dimension has to cover all
 * five. A missing line on the guide bot would otherwise fall back to the idle
 * copy and look deliberate.
 */
export type DimensionId = 'clarify' | 'entities' | 'code' | 'complexity' | 'followups'

export interface Dimension {
  id: DimensionId
  title: string
  /** Share of the score, in percent. The five add to SHARE_TOTAL. */
  share: number
  /** Minutes it usually gets in a 45 minute slot. */
  minutes: number
  /** The matching section on a solution page, so the two cannot drift apart. */
  section: string
  /** One line saying what is being judged, not what to do about it. */
  claim: string
  /** What gets written down when it goes well. */
  strong: string[]
  /** What costs marks, in the words a debrief would use. */
  weak: string[]
  /** Background fill for this dimension's bar and dot. */
  tint: string
  /**
   * Left border colour for the card that carries the same identity. Scoped to
   * one side on purpose: a bare `border-accent-1` repaints all four and the
   * card stops matching every other card in the app.
   */
  edge: string
}

export const DIMENSIONS: Dimension[] = [
  {
    id: 'clarify',
    title: 'Clarifying the problem',
    share: 15,
    minutes: 5,
    section: 'Clarify before you write anything',
    claim:
      'The questions asked before the first line, and whether they are the ones the statement left open.',
    strong: [
      'Names an uncovered case and picks a side.',
      'Asks what a refused call returns.',
      'Writes the answers down and sticks to them.',
    ],
    weak: [
      'Typing in the first thirty seconds.',
      'Asking what the statement already answers.',
      'Finding the ambiguity at minute thirty.',
    ],
    tint: 'bg-brand',
    edge: 'border-l-brand',
  },
  {
    id: 'entities',
    title: 'Entities and who owns what',
    share: 30,
    minutes: 8,
    section: 'Entities and who owns what',
    claim: 'The class list, and whether each class holds the state only it should touch.',
    strong: [
      'Each field lives on the object that keeps it correct.',
      'One class swaps out without editing the rest.',
      'Names come from the problem, not a pattern book.',
    ],
    weak: [
      'One class holds everything, the rest are bags of data.',
      'Callers reach through two objects to get a third.',
      'A pattern used because it is known, not needed.',
    ],
    tint: 'bg-accent-1',
    edge: 'border-l-accent-1',
  },
  {
    id: 'code',
    title: 'Code that runs',
    share: 20,
    minutes: 22,
    section: 'The thinking process, in order',
    claim:
      'Whether it executes, and whether the edge cases raised at the start actually behave that way.',
    strong: [
      'Signatures first, bodies after.',
      'Empty and repeat cases behave as promised.',
      'Walks the example by hand, catches own bug.',
    ],
    weak: [
      'Pseudocode that never becomes code.',
      'A return type that changes halfway down.',
      'Errors the caller cannot handle.',
    ],
    tint: 'bg-accent-2',
    edge: 'border-l-accent-2',
  },
  {
    id: 'complexity',
    title: 'Complexity per method',
    share: 15,
    minutes: 3,
    section: 'Complexity',
    claim: 'A cost for each method, and the trade you would make if the mix of calls changed.',
    strong: [
      'A cost per method, not one for the class.',
      'Names the linear op and why it is fine.',
      'Says what changes if reads beat writes ten to one.',
    ],
    weak: [
      'Calling the whole design constant time.',
      'A figure without saying what n counts.',
      'Silent until asked.',
    ],
    tint: 'bg-accent-3',
    edge: 'border-l-accent-3',
  },
  {
    id: 'followups',
    title: 'Follow-ups and extension',
    share: 20,
    minutes: 7,
    section: 'Follow-ups the interviewer will reach for',
    claim:
      'What happens at "now suppose", which is usually where the level you get hired at is decided.',
    strong: [
      'Answers with a decomposition, not a rewrite.',
      'Points at the seam that already takes the change.',
      'Says what would move and what would not.',
    ],
    weak: [
      'Reaching for the keyboard on a shape question.',
      'Reaching for a queue before the model is settled.',
      'Out of time after thirty minutes of typing.',
    ],
    tint: 'bg-accent-4',
    edge: 'border-l-accent-4',
  },
]

export const SHARE_TOTAL = DIMENSIONS.reduce((sum, item) => sum + item.share, 0)

/** The slot these minutes are budgeted against. */
export const SLOT_MINUTES = DIMENSIONS.reduce((sum, item) => sum + item.minutes, 0)
