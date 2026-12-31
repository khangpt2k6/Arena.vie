/**
 * What a recorded round is made of.
 *
 * A replay holds events, never results. Whether a call was good is worked out
 * afterwards by running the grading tests on the files as they stood at that
 * moment, in the browser of whoever is watching, so a shared replay cannot
 * claim a score it did not earn.
 */

export type Files = Record<string, string>

/** `del` characters at `at` replaced with `ins`. One splice covers any edit to one file. */
export interface Patch {
  path: string
  at: number
  del: number
  ins: string
  /** The file did not exist before this. */
  born?: 1
  /** The file is gone after this. */
  gone?: 1
}

/** `t` is milliseconds since the round began. */
export type ReplayEvent =
  /** The candidate typed, or used the explorer. */
  | { t: number; k: 'edit'; p: Patch }
  | { t: number; k: 'open'; path: string }
  | { t: number; k: 'ask'; text: string; to: 'agent' | 'chat' }
  | { t: number; k: 'say'; text: string }
  /** The agent read a file. */
  | { t: number; k: 'look'; path: string }
  /** The agent proposed a change. `take` names the scripted edit when Rook wrote it. */
  | { t: number; k: 'diff'; id: string; p: Patch; why: string; take?: string }
  /** The candidate's answer to it, and how long the diff was on screen. */
  | { t: number; k: 'call'; id: string; yes: boolean; auto?: 1; ms: number }
  | { t: number; k: 'run'; by: 'you' | 'agent'; cmd: string; code: number; passed?: number; failed?: number }
  | { t: number; k: 'submit'; passed: number; total: number }
  /** The reference solution was opened. */
  | { t: number; k: 'peek' }

export type AgentKind = 'rook' | 'live'

export interface QuizAnswer {
  /** The question, as asked, so a shared replay shows it without regenerating it. */
  name: string
  ask: string
  picked: string
  answer: string
}

export interface Replay {
  v: 1
  id: string
  slug: string
  /** Fingerprint of the problem's files this was recorded on. They have to match for it to play back. */
  starter: string
  /** Who wrote the diffs. Absent until the first one. */
  agent?: AgentKind
  /** What that agent calls itself, when it is one the candidate brought along. */
  by?: string
  startedAt: number
  /**
   * Files that already differed from the problem's starter when recording
   * began, null for a deleted one. Empty for a round recorded from the start.
   */
  base?: Record<string, string | null>
  events: ReplayEvent[]
  quiz?: QuizAnswer[]
}

/** One snapshot against every grading test, as the engine reports it. */
export interface Grade {
  /** Files that do not parse, the usual state of a file somebody is typing in. */
  broken: { path: string; line: number; message: string }[]
  passed: string[]
  /** Test to the one line of its failure worth reading. */
  failed: Record<string, string>
  /** With lines watched: the failing tests that run through any of them. */
  through?: string[]
  /** And those lines, [path, line, score], likeliest to be the cause first. */
  suspects?: [string, number, number][]
}
