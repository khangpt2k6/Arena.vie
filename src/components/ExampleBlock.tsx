import { useMemo, useState } from 'react'
import { methodsAtLevel } from '../problems/starter'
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

/** How many call lines an example shows before it stops being read. */
const LINE_CAP = 5

interface Split {
  /** Calls to the methods this level introduces. The point of the example. */
  focus: string[]
  /** Everything that only put the object into the right state first. */
  setup: string[]
}

/**
 * One aligned `call -> value` line per call, with the setup held back.
 *
 * A full trace runs to ten or more lines, and nine of them can be the same
 * `add_file(...) -> True` over and over. Leading with the calls this level is
 * actually about keeps the example to a few lines; the setup is still there
 * behind the toggle, because a return value nobody can trace back to a state
 * teaches nothing.
 *
 * A problem with no level bands has no way to tell the two apart, so every
 * call is focus and there is nothing to collapse.
 */
function split(sample: TestCase, starter: string, level: number): Split {
  const own = new Set(methodsAtLevel(starter, level))
  const focus: string[] = []
  const setup: string[] = []

  const calls: TraceCall[] = []
  for (const step of sample.steps ?? []) {
    for (const call of step.calls ?? []) calls.push(call)
  }

  // Only the calls that return something set the arrow column, so a run of
  // void calls cannot push every arrow off to the right.
  const width = Math.max(
    0,
    ...calls.filter((call) => call.returns).map((call) => callText(call).length),
  )
  const line = (call: TraceCall) => {
    const head = callText(call)
    return call.returns ? `${head.padEnd(width)}  ->  ${call.returns}` : head
  }

  for (const call of calls) {
    const isSetup = own.size > 0 && !own.has(call.method)
    ;(isSetup ? setup : focus).push(line(call))
  }
  return { focus, setup }
}

function Block({ lines }: { lines: string[] }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-surface-alt px-3 py-2 font-mono text-[12px] leading-6 text-ink">
      {lines.join('\n')}
    </pre>
  )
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

export function ExampleBlock({
  sample,
  starter,
  level,
}: {
  sample: TestCase
  starter: string
  level: number
}) {
  const { focus, setup } = useMemo(() => split(sample, starter, level), [level, sample, starter])
  const [setupOpen, setSetupOpen] = useState(false)

  // An example earns its place by being read, and a fifteen line one is
  // skipped. A handful of calls carries the shape; the console has the rest.
  const body = focus.length > 0 ? focus : setup
  const shown = body.slice(0, LINE_CAP)
  const hidden = body.length - shown.length

  return (
    <section className="mt-4">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
        <h4 className="text-[13px] font-semibold text-ink">Example</h4>
        <span className="text-[11px] text-muted">{sample.name}</span>
      </div>

      {focus.length === 0 && setup.length === 0 ? (
        <Fallback sample={sample} />
      ) : (
        <>
          {setup.length > 0 && (
            <div className="mb-1.5">
              <button
                type="button"
                onClick={() => setSetupOpen((open) => !open)}
                className="press text-[11px] font-medium text-brand-dark hover:underline"
              >
                {setupOpen
                  ? 'Hide the setup'
                  : `Show the ${setup.length} earlier calls that set this up`}
              </button>
              {setupOpen && (
                <div className="animate-fade-up mt-1.5">
                  <Block lines={setup} />
                </div>
              )}
            </div>
          )}
          <Block lines={shown} />
        </>
      )}

      <p className="mt-1.5 text-[11px] text-muted">
        {hidden > 0
          ? `From the sample case the judge runs. ${hidden} more calls in the Testcase tab.`
          : 'From the sample case the judge runs.'}
      </p>
    </section>
  )
}

/** The sample case that best illustrates a level, or nothing to draw from. */
export function exampleFor(tests: TestCase[], level: number): TestCase | undefined {
  return tests.find((test) => test.sample && test.level === level && !test.perf)
}
