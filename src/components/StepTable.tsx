import type { TraceCall, TraceStep } from '../problems/types'

/** Trailing blank lines are the runner's, not the submission's. */
const TRAILING = /\n+$/

export interface StepRow {
  index: number
  cmd: string
  calls: TraceCall[]
  expected: string[]
  actual?: string[]
  /** The first row where your output stopped matching. */
  diverged: boolean
  /**
   * Set on every row below the first mismatch. Steps are cut out of one run of
   * lines using the expected line counts, so a step that printed one line too
   * many or too few shifts every line after it into the wrong row. Past that
   * point a row's actual column holds a neighbour's output, not this step's.
   */
  unchecked?: boolean
  /**
   * The command whose output never arrived, because the run stopped before it
   * finished printing. Distinct from `diverged`: this step did not print the
   * wrong thing, it did not print. Accusing it sends the reader to a command
   * that is very often fine, while the exception that killed the run is
   * somewhere at or before it.
   */
  truncated?: boolean
}

export interface RowsReport {
  rows: StepRow[]
  /** Lines printed minus lines expected. Non zero is what causes the shift. */
  lineDelta: number
  /**
   * The command the run was inside when the output ran out, 1 based, or null
   * when enough lines arrived to cover the script. A crash is the usual cause.
   */
  stoppedAt: number | null
  /**
   * The last command that printed everything it owed and printed it correctly,
   * 1 based, or 0 when none did. On a run that stopped this is the far edge of
   * what is known to have worked, which is the useful half of a crash report.
   */
  lastGood: number
}

/**
 * Splits an actual output run across the same command boundaries as the
 * expected run, so a mismatch can be pointed at a specific command instead of
 * a line number in a wall of text.
 */
export function buildRows(steps: TraceStep[], actual?: string): StepRow[] {
  return buildReport(steps, actual).rows
}

/**
 * The cut is made with the expected line counts, because the actual run does
 * not say where one step's output ends. That holds right up to the first
 * mismatch and not one row further: a step that printed an extra line pushes
 * every later line into its neighbour's row, and those rows would then show
 * one step's output under another step's name. So the split stops there, and
 * `lineDelta` carries the one number that explains the shift.
 */
export function buildReport(steps: TraceStep[], actual?: string): RowsReport {
  const actualLines = actual === undefined ? undefined : actual.replace(TRAILING, '').split('\n')
  const lines = actualLines && actualLines[0] === '' && actualLines.length === 1 ? [] : actualLines

  // Where the output ran out, worked out on its own pass over the expected
  // counts. It cannot ride along with the comparison below, because that stops
  // at the first mismatch and a run can both print a wrong value and then die.
  let stoppedAt: number | null = null
  if (lines) {
    let seen = 0
    for (const [index, step] of steps.entries()) {
      if (step.out.length > 0 && seen + step.out.length > lines.length) {
        stoppedAt = index + 1
        break
      }
      seen += step.out.length
    }
  }

  let cursor = 0
  let alreadyDiverged = false
  let lastGood = 0

  const rows = steps.map((step, index) => {
    const row: StepRow = {
      index: index + 1,
      cmd: step.cmd,
      calls: step.calls ?? [],
      expected: step.out,
      diverged: false,
    }
    if (!lines) return row

    // Below the first mismatch the cut is no longer trustworthy, so the row is
    // left without an actual column rather than filled with a neighbour's
    // lines. Showing those reported a second and a third failure for what is
    // one mistake.
    if (alreadyDiverged) {
      row.unchecked = true
      return row
    }

    // The command the output ran out in. Nothing it printed can be compared,
    // and what it did not print is the run ending rather than a wrong answer.
    if (row.index === stoppedAt) {
      row.truncated = true
      alreadyDiverged = true
      return row
    }

    const slice = lines.slice(cursor, cursor + step.out.length)
    cursor += step.out.length
    row.actual = slice

    const same =
      slice.length === step.out.length &&
      slice.every((line, offset) => line.trimEnd() === step.out[offset].trimEnd())
    if (!same) {
      row.diverged = true
      alreadyDiverged = true
    } else if (step.out.length > 0) {
      lastGood = row.index
    }
    return row
  })

  const expectedTotal = steps.reduce((sum, step) => sum + step.out.length, 0)
  return { rows, lineDelta: lines ? lines.length - expectedTotal : 0, stoppedAt, lastGood }
}

/** `keys() -> ['c', 'b']`, so the return type is never a guess. */
function renderCall(call: TraceCall): string {
  const head = call.property ? call.method : `${call.method}(${call.args.join(', ')})`
  return call.returns ? `${head} -> ${call.returns}` : head
}

function Calls({ calls }: { calls: TraceCall[] }) {
  if (calls.length === 0) return <span className="text-line-strong">-</span>
  return (
    <span className="whitespace-pre-wrap">
      {calls.map((call, index) => (
        <span key={index} className="block">
          {renderCall(call)}
        </span>
      ))}
    </span>
  )
}

function Lines({ values, muted }: { values: string[]; muted?: boolean }) {
  if (values.length === 0) {
    return <span className={muted ? 'text-line-strong' : 'text-muted'}>-</span>
  }
  return (
    <span className="whitespace-pre-wrap">
      {values.map((line, index) => (
        <span key={index} className="block">
          {line === '' ? ' ' : line}
        </span>
      ))}
    </span>
  )
}

export function StepTable({ rows, showActual }: { rows: StepRow[]; showActual: boolean }) {
  const hasCalls = rows.some((row) => row.calls.length > 0)
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full font-mono text-[12px] leading-5">
        <thead>
          <tr className="border-b border-line bg-surface-alt/70 text-left font-sans text-[11px] font-semibold text-muted">
            <th className="w-8 px-2 py-1.5 text-right">#</th>
            <th className="px-3 py-1.5">Command</th>
            {hasCalls && <th className="px-3 py-1.5">Calls</th>}
            <th className="px-3 py-1.5">{showActual ? 'Expected' : 'Printed'}</th>
            {showActual && <th className="px-3 py-1.5">Yours</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.index}
              className={`border-b border-line align-top transition-colors last:border-0 ${
                row.diverged || row.truncated
                  ? 'bg-hard/[0.07] shadow-[inset_2px_0_0_var(--color-hard)]'
                  : row.unchecked
                    ? 'opacity-70'
                    : 'hover:bg-surface-alt/50'
              }`}
            >
              <td className="px-2 py-1.5 text-right font-sans text-[11px] tabular-nums text-muted">
                {row.index}
              </td>
              <td className="px-3 py-1.5 text-ink">{row.cmd}</td>
              {hasCalls && (
                <td className="px-3 py-1.5 text-ink">
                  <Calls calls={row.calls} />
                </td>
              )}
              <td className="px-3 py-1.5 text-ink-soft">
                <Lines values={row.expected} muted />
              </td>
              {showActual && (
                <td
                  className={`px-3 py-1.5 ${
                    row.diverged || row.truncated ? 'text-hard' : 'text-ink-soft'
                  }`}
                >
                  {row.truncated ? (
                    <span className="font-sans text-[11px] font-bold uppercase tracking-[0.06em]">stopped here</span>
                  ) : row.unchecked ? (
                    <span className="font-sans text-[11px] text-muted">not compared</span>
                  ) : (
                    <Lines values={row.actual ?? []} muted />
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
