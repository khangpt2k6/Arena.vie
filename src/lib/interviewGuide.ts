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
      'Names a case the statement does not cover, then says which way you are taking it.',
      'Asks what a refused call returns before writing anything that can refuse.',
      'Writes the answers down and holds to them for the rest of the hour.',
    ],
    weak: [
      'Typing inside the first thirty seconds.',
      'Only asking things the statement already answers.',
      'Finding the ambiguity at minute thirty, then rewriting.',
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
      'Every field sits on the object responsible for keeping it correct.',
      'One class can be swapped out without editing the other three.',
      'The names come out of the problem, not out of the pattern catalogue.',
    ],
    weak: [
      'One class holds everything and the rest are bags of data.',
      'A caller reaches through two objects to get at a third.',
      'A pattern applied because it is known, not because it is needed.',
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
      'Signatures settled first, bodies after.',
      'The empty case and the repeat case do what you said they would.',
      'Walking the example by hand and catching your own bug.',
    ],
    weak: [
      'Pseudocode that never turns into code.',
      'A return type that changes halfway down the file.',
      'An error raised where the caller has no useful way to handle it.',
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
      'One figure per method rather than one for the class.',
      'Naming the operation that is linear, and why you accepted it.',
      'Saying what you would change if reads outnumbered writes ten to one.',
    ],
    weak: [
      'Calling the whole design constant time.',
      'Quoting a figure without saying what n counts.',
      'Saying nothing until asked.',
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
      'Answering with a decomposition instead of a rewrite.',
      'Pointing at the seam in the design that already takes the change.',
      'Saying out loud what would have to move, and what would not.',
    ],
    weak: [
      'Reaching for the keyboard to answer a question about shape.',
      'Reaching for a queue or a service before the object model is settled.',
      'Running out of time, because the first thirty minutes went on typing.',
    ],
    tint: 'bg-accent-4',
    edge: 'border-l-accent-4',
  },
]

export const SHARE_TOTAL = DIMENSIONS.reduce((sum, item) => sum + item.share, 0)

/** The slot these minutes are budgeted against. */
export const SLOT_MINUTES = DIMENSIONS.reduce((sum, item) => sum + item.minutes, 0)
