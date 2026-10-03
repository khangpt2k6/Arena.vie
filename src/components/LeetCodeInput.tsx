import { caseParams } from '../problems/leetcode'
import type { LeetCodeSpec, TestCase } from '../problems/types'

/**
 * A LeetCode format case's input the way LeetCode's console shows it: one
 * box per parameter under `name =`, or the two raw lines of a design case.
 *
 * A generated performance input can run to tens of thousands of characters,
 * so a long value is cut with a note of how much is hidden.
 */

const SHOWN_CHARS = 1500

function clip(value: string): string {
  if (value.length <= SHOWN_CHARS) return value
  const rest = value.length - SHOWN_CHARS
  return `${value.slice(0, SHOWN_CHARS)} ... (${rest.toLocaleString('en-US')} more characters)`
}

export function LeetCodeInput({ test, spec }: { test: TestCase; spec: LeetCodeSpec }) {
  const params = caseParams(spec, test.level, test.input)
  return (
    <div>
      <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">Input</div>
      <div className="space-y-1.5">
        {params.map((param, index) => (
          <div key={index}>
            {param.name && <div className="mb-0.5 font-mono text-[12px] text-muted">{param.name} =</div>}
            <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink ring-1 ring-inset ring-line">
              {clip(param.value)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  )
}
