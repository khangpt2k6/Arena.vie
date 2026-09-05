import type { TraceCall, TraceStep } from '../problems/types'

export interface StepRow {
  index: number
  cmd: string
  calls: TraceCall[]
  expected: string[]
  actual?: string[]
  /** The first row where your output stopped matching. */
  diverged: boolean
}

/**
 * Splits an actual output run across the same command boundaries as the
 * expected run, so a mismatch can be pointed at a specific command instead of
 * a line number in a wall of text.
 */
export function buildRows(steps: TraceStep[], actual?: string): StepRow[] {
  const actualLines = actual === undefined ? undefined : actual.replace(/\n+$/, '').split('\n')
  const lines = actualLines && actualLines[0] === '' && actualLines.length === 1 ? [] : actualLines

  let cursor = 0
  let alreadyDiverged = false

  return steps.map((step, index) => {
    const row: StepRow = {
      index: index + 1,
      cmd: step.cmd,
      calls: step.calls ?? [],
      expected: step.out,
      diverged: false,
    }
    if (!lines) return row

    const slice = lines.slice(cursor, cursor + step.out.length)
    cursor += step.out.length
    row.actual = slice

    const same =
      slice.length === step.out.length &&
      slice.every((line, offset) => line.trimEnd() === step.out[offset].trimEnd())
    if (!same && !alreadyDiverged) {
      row.diverged = true
      alreadyDiverged = true
    }
    return row
  })
}

/** `keys() -> ['c', 'b']`, so the return type is never a guess. */
function renderCall(call: TraceCall): string {
  const head = call.property ? call.method : `${call.method}(${call.args.join(', ')})`
  return call.returns ? `${head} -> ${call.returns}` : head
}

function Calls({ calls }: { calls: TraceCall[] }) {
  if (calls.length === 0) return <span className="text-line">-</span>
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
    return <span className={muted ? 'text-line' : 'text-muted'}>-</span>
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
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full font-mono text-[12px] leading-5">
        <thead>
          <tr className="border-b border-line bg-surface-alt text-left font-sans text-[11px] font-medium text-muted">
            <th className="w-8 px-2 py-1.5 text-right">#</th>
            <th className="px-3 py-1.5">Command</th>
            {hasCalls && <th className="px-3 py-1.5">Call and return value</th>}
            <th className="px-3 py-1.5">{showActual ? 'Expected' : 'Printed'}</th>
            {showActual && <th className="px-3 py-1.5">Yours</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.index}
              className={`border-b border-line align-top last:border-0 ${
                row.diverged ? 'bg-hard/10' : ''
              }`}
            >
              <td className="px-2 py-1.5 text-right font-sans text-[11px] text-muted">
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
                <td className={`px-3 py-1.5 ${row.diverged ? 'text-hard' : 'text-ink-soft'}`}>
                  <Lines values={row.actual ?? []} muted />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
