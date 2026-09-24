import { useMemo, useState } from 'react'
import { methodsAtLevel, methodsRequiredAt } from '../problems/starter'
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

/**
 * How many call lines an example shows when nothing forces it wider.
 *
 * The example grows past this only to fit one call per method the level asks
 * for, which is the whole point of it: a reader has to be able to see every
 * method they are about to write being called.
 */
const MIN_LINES = 5

/** Stands in for a run of calls left out between two shown lines. */
const GAP = '...'

/** How far over budget a trace may run before it is trimmed at all. */
const SLACK = 2

interface Line {
  method: string
  text: string
}

interface Split {
  /** Calls to the methods this level introduces. The point of the example. */
  focus: Line[]
  /** Everything that only put the object into the right state first. */
  setup: string[]
}

/**
 * One aligned `call -> value` line per call, with the setup held back.
 *
 * A full trace runs to ten or more lines, and nine of them can be the same
 * `add_file(...) -> True` over and over. Leading with the calls this level is
 * actually about keeps the example short; the setup is still there behind the
 * toggle, because a return value nobody can trace back to a state teaches
 * nothing.
 *
 * A problem with no level bands has no way to tell the two apart, so every
 * call is focus and there is nothing to collapse.
 */
function split(sample: TestCase, starter: string, level: number): Split {
  const own = new Set(methodsAtLevel(starter, level))
  const focus: Line[] = []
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
  const text = (call: TraceCall) => {
    const head = callText(call)
    return call.returns ? `${head.padEnd(width)}  ->  ${call.returns}` : head
  }

  for (const call of calls) {
    const isSetup = own.size > 0 && !own.has(call.method)
    if (isSetup) setup.push(text(call))
    else focus.push({ method: call.method, text: text(call) })
  }
  return { focus, setup }
}

/**
 * The lines to print, chosen so every method the level asks for appears once.
 *
 * Taking the first handful of calls is what a trace-shaped example wants and
 * it hid the method the example was named after: a level 3 sample opens with
 * two `add_user` calls and three `add_file_by` calls, so a five line window
 * stopped one call short of the `merge_users` the whole case exists to show.
 * So the first call of every required method is kept first, and the budget
 * that is left over is spent on the calls around them, in trace order.
 *
 * Order is trace order, always. These lines are a run of calls against one
 * object, and a return value only makes sense after the calls that led to it.
 * Where a run is dropped the block says so with a `...` line rather than
 * quietly splicing two distant calls together.
 */
function choose(focus: Line[], required: string[]): { lines: string[]; hidden: number } {
  const wanted = new Set(required)
  const keep = new Set<number>()

  const seen = new Set<string>()
  focus.forEach((line, index) => {
    if (seen.has(line.method)) return
    seen.add(line.method)
    // The constructor is kept for the same reason the methods are: it is the
    // line that names the class and shows what building one takes.
    if (line.method === '__init__' || wanted.has(line.method)) keep.add(index)
  })

  // Two lines over budget read better than a `...` dropped into the middle of
  // a short trace, so a trace that nearly fits is shown whole.
  const cap = Math.max(MIN_LINES, keep.size)
  const budget = focus.length <= cap + SLACK ? focus.length : cap
  for (let index = 0; index < focus.length && keep.size < budget; index += 1) {
    keep.add(index)
  }

  const chosen = [...keep].sort((a, b) => a - b)
  const printed = new Set(chosen.map((index) => focus[index].method))
  const lines: string[] = []
  let previous = -1
  for (const index of chosen) {
    // A gap is worth marking when it hides a call the reader cannot see
    // anywhere else. A dropped repeat of a method that is already on screen,
    // which is what most of these are, would only add noise.
    const dropped = focus.slice(previous + 1, index)
    if (previous >= 0 && dropped.some((line) => !printed.has(line.method))) {
      lines.push(GAP)
    }
    lines.push(focus[index].text)
    previous = index
  }
  return { lines, hidden: focus.length - chosen.length }
}

function Block({ lines }: { lines: string[] }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-surface-alt/70 px-3.5 py-2.5 font-mono text-[12px] leading-6 text-ink">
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
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">{label}</div>
          <pre className="overflow-x-auto rounded-xl border border-line bg-surface-alt/70 px-3 py-2 font-mono text-[12px] leading-5 text-ink">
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
  const required = useMemo(() => methodsRequiredAt(starter, level), [level, starter])
  const { lines, hidden } = useMemo(() => choose(focus, required), [focus, required])
  const [setupOpen, setSetupOpen] = useState(false)

  const shown = lines.length > 0 ? lines : setup

  return (
    <section className="mt-5">
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <h4 className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink">Example</h4>
        <span className="h-3 w-px bg-line-strong" aria-hidden="true" />
        <span className="text-[12px] text-muted">{sample.name}</span>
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
                className="press inline-flex items-center gap-1 rounded-full px-1 text-[11px] font-semibold text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink"
              >
                {setupOpen ? 'Hide setup' : `Show ${setup.length} setup calls`}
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

      {hidden > 0 && (
        <p className="mt-1.5 text-[11px] text-muted">+{hidden} more in Testcase.</p>
      )}
    </section>
  )
}

/** The sample case that best illustrates a level, or nothing to draw from. */
export function exampleFor(tests: TestCase[], level: number): TestCase | undefined {
  return tests.find((test) => test.sample && test.level === level && !test.perf)
}
