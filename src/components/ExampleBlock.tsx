import type { TestCase, TraceCall } from '../problems/types'

/**
 * The worked example for one level, read off that level's sample case.
 *
 * Authoring examples by hand is the obvious approach and the wrong one: a
 * hand written `find_files('/data', '.txt')` drifts from the judge the moment
 * a case is regenerated, and a statement that disagrees with the tests is
 * worse than a statement with no example at all. `scripts/record_calls.py`
 * already records the real calls a sample case makes and what the reference
 * returned, so this reads that trace instead. It cannot go stale.
 *
 * The trace only carries calls into the classes the starter names, so what
 * shows up here is the public contract and nothing internal.
 */

/** `find_files('/data', '.txt')`, or a bare name for a property read. */
function callText(call: TraceCall): string {
  if (call.property) return call.method
  const head = call.method === '__init__' ? call.target : call.method
  return `${head}(${call.args.join(', ')})`
}

interface Row {
  call: string
  /** Absent for a call that returns nothing, which is not the same as None. */
  returns?: string
}

function rowsFor(sample: TestCase): Row[] {
  const rows: Row[] = []
  for (const step of sample.steps ?? []) {
    for (const call of step.calls ?? []) {
      rows.push({ call: callText(call), returns: call.returns ?? undefined })
    }
  }
  return rows
}

function Fallback({ sample }: { sample: TestCase }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(
        [
          ['Input', sample.input],
          ['Output', sample.expected],
        ] as const
      ).map(([label, body]) => (
        <div key={label}>
          <div className="mb-1 text-[11px] font-medium text-muted">{label}</div>
          <pre className="overflow-x-auto rounded-lg bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink">
            {body}
          </pre>
        </div>
      ))}
    </div>
  )
}

export function ExampleBlock({ sample }: { sample: TestCase }) {
  const rows = rowsFor(sample)

  return (
    <section className="mt-4">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
        <h4 className="text-[13px] font-semibold text-ink">Example</h4>
        <span className="text-[11px] text-muted">{sample.name}</span>
      </div>

      {rows.length === 0 ? (
        <Fallback sample={sample} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full font-mono text-[12px] leading-5">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-left font-sans text-[11px] font-medium text-muted">
                <th className="px-3 py-1.5">Call</th>
                <th className="px-3 py-1.5">Returns</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-line align-top last:border-0">
                  <td className="whitespace-pre-wrap px-3 py-1 text-ink">{row.call}</td>
                  <td className="whitespace-pre-wrap px-3 py-1 text-ink-soft">
                    {row.returns ?? <span className="text-line">-</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-1.5 text-[11px] text-muted">
        Taken from the sample case the judge runs. The Testcase tab below has its full script and
        printed output.
      </p>
    </section>
  )
}

/** The sample case that best illustrates a level, or nothing to draw from. */
export function exampleFor(tests: TestCase[], level: number): TestCase | undefined {
  return tests.find((test) => test.sample && test.level === level && !test.perf)
}
