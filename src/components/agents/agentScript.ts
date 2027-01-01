/*
 * A minute of an AI round with the candidate's own agent, seen from both windows.
 *
 * The round is Ride Fares and the two edits are the first two Rook hands over
 * in it. Both turn the visible tests green and only the second one is right.
 * What the end says about them is what the review of that round found when it
 * ran the hidden tests with and without each edit (sampleReview.gen.ts).
 */
export type Line =
  | { kind: 'you'; text: string }
  | { kind: 'tool'; name: string; arg: string; note?: string }
  | { kind: 'heard'; yes: boolean; text: string }

export interface Edit {
  path: string
  rows: readonly (readonly ['+' | '-' | ' ', string])[]
  /** The answer it gets, and what the hidden tests said about that. */
  answer: 'accept' | 'reject'
  verdict: string
}

export const TITLE = 'Ride Fares'
/** Ten characters out of the alphabet the real ones are drawn from. */
export const CODE = 'K7QF2-M9DXA'

export const EDITS: readonly Edit[] = [
  {
    path: 'rides/rates.py',
    rows: [
      ['+', 'def _amount(text: str) -> int:'],
      ['+', '    return round(float(text) * 100)'],
      ['-', 'per_km_cents=to_cents(entry["per_km"]),'],
      ['+', 'per_km_cents=_amount(entry["per_km"]),'],
    ],
    answer: 'reject',
    verdict: 'A hidden test fails with it.',
  },
  {
    path: 'rides/money.py',
    rows: [
      [' ', 'def to_cents(text: str) -> int:'],
      ['-', '    return int(float(text.strip()) * 100)'],
      ['+', '    return round_half_up('],
      ['+', '        Decimal(text.strip()) * 100)'],
    ],
    answer: 'accept',
    verdict: '4 more tests pass with it.',
  },
]

export interface Frame {
  /** Milliseconds from the start. */
  at: number
  lines: readonly Line[]
  /** Whether the last line is still being typed. */
  typing: boolean
  joined: boolean
  /** The edit that waits for an answer. */
  edit: number | null
  /** The button going down. */
  pressed: 'accept' | 'reject' | null
  /** How many of the answers are graded. */
  graded: number
  /** What has to cross now: the agent's edit, or the candidate's answer. */
  sends?: 'agent' | 'you'
}

function direct(): Frame[] {
  const steps: { at: number; change: Partial<Frame> | ((now: Frame) => Partial<Frame>) }[] = []
  let clock = 500
  const add = (change: (typeof steps)[number]['change']) => steps.push({ at: clock, change })
  const wait = (ms: number) => {
    clock += ms
  }
  const print = (line: Line) => add(({ lines }) => ({ lines: [...lines, line], typing: false }))
  const type = (text: string) => {
    for (let end = 1; end <= text.length; end++) {
      add(({ lines }) => ({ lines: [...(end === 1 ? lines : lines.slice(0, -1)), { kind: 'you', text: text.slice(0, end) }], typing: true }))
      wait(28)
    }
  }
  /** A dot takes this long to get across. */
  const CROSSING = 440

  type(`Join my Arena round with the code ${CODE}`)
  wait(300)
  add({ typing: false, sends: 'agent' })
  wait(CROSSING)
  add({ joined: true })
  print({ kind: 'tool', name: 'join_round', arg: TITLE })
  wait(900)
  type('Do Stage 1. Find the root cause.')
  wait(400)
  for (const path of ['rides/rates.py', 'rides/money.py']) {
    print({ kind: 'tool', name: 'read_file', arg: path })
    wait(420)
  }
  print({ kind: 'tool', name: 'run_command', arg: 'pytest -k stage1', note: '1 failed, 2 passed' })
  wait(900)

  const heard = ['Fix the cause. The promo loader calls to_cents too.', 'Yes.']
  EDITS.forEach(({ path, answer }, index) => {
    print({ kind: 'tool', name: 'write_file', arg: path, note: 'waits for you' })
    wait(120)
    add({ sends: 'agent' })
    wait(CROSSING)
    add({ edit: index })
    wait(index ? 1900 : 2600)
    add({ pressed: answer })
    wait(260)
    add({ sends: 'you' })
    wait(CROSSING)
    add({ edit: null, pressed: null })
    print({ kind: 'heard', yes: answer === 'accept', text: heard[index] })
    wait(index ? 500 : 1100)
  })
  for (let graded = 1; graded <= EDITS.length; graded++) {
    add({ graded })
    wait(700)
  }

  let now: Frame = { at: 0, lines: [], typing: false, joined: false, edit: null, pressed: null, graded: 0 }
  const frames = [now]
  for (const { at, change } of steps) {
    now = { ...now, sends: undefined, ...(typeof change === 'function' ? change(now) : change), at }
    frames.push(now)
  }
  return frames
}

export const FRAMES = direct()
export const LAST = FRAMES.length - 1
