import type { CompanyTag } from '../../problems/types'

/** What kind of round it is, for the mark beside it. */
export type RoundKind =
  /** A person asks about you: recruiter call, behavioral, values, hiring manager. */
  | 'talk'
  /** Timed and alone: CodeSignal, HackerRank, a proctored test. */
  | 'assessment'
  /** Live algorithm or data structure coding. */
  | 'coding'
  /** Live practical coding: classes, a small service, an API to call. */
  | 'practical'
  /** Live coding where an AI assistant is part of the round. */
  | 'ai'
  /** Reading, reviewing or fixing code that is already there. */
  | 'review'
  /** Whiteboard: system or data design. */
  | 'design'
  /** Done at home over hours or days. */
  | 'takehome'

export interface LoopRound {
  /** What the company or its candidates call it. */
  name: string
  kind: RoundKind
  /** Minutes, as reported. Left out when nobody says. */
  minutes?: number
  /** How many of them there are in a row, each that long, when it is more than one. */
  times?: number
  /** What happens in it, in one or two sentences. */
  what: string
  /** Problems on this site to play for it, the most likely first. Empty for a talk. */
  practice: string[]
  /** For a talk: what candidates say they were asked, in our own words. */
  ask?: string[]
  /** You judge somebody else's change in it, so the merge queue is practice too. */
  queue?: true
  /** Who says so, and when. */
  basis: string
}

/** One company's interview, in the order it is given. */
export interface CompanyLoop {
  company: CompanyTag
  /** Whose loop this is. */
  role: string
  /** What sets it apart, in one sentence. */
  gist: string
  /**
   * How much there is to go on. Strong: the company's own guide, or three or
   * more intern reports that agree. Some: one or two intern reports. Thin: put
   * together from full time reports or question lists.
   */
  evidence: 'strong' | 'some' | 'thin'
  /** The month this was last checked, 2026-12. */
  checked: string
  rounds: LoopRound[]
  /** The pages behind it, the best first. */
  sources: { label: string; url: string }[]
}
