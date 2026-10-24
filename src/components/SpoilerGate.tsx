import { Sparkle } from './brand/Sparkle'
import { Owl } from './Owl'

// Line widths of the blurred page behind the gate, as a share of the card.
const LINES = [38, 72, 64, 0, 46, 80, 58, 70, 0, 34, 66, 52]

/** A frosted, unreadable page with one button on it. Stands in for the solution until it is asked for. */
export function SpoilerGate({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="animate-fade-up relative overflow-hidden rounded-2xl border border-line bg-surface-alt/50">
      <div aria-hidden="true" className="space-y-2.5 px-5 py-6 blur-[3px] select-none">
        {LINES.map((width, index) =>
          width === 0 ? (
            <div key={index} className="h-2" />
          ) : (
            <div
              key={index}
              className={`h-2.5 rounded-full ${index % 4 === 1 ? 'bg-brand/35' : 'bg-line-strong'}`}
              style={{ width: `${width}%`, marginLeft: index % 3 === 2 ? '1.25rem' : undefined }}
            />
          ),
        )}
      </div>

      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(closest-side,var(--color-surface)_35%,color-mix(in_srgb,var(--color-surface)_40%,transparent))]">
        <div className="flex flex-col items-center gap-3.5">
          {/* The owl is thinking, which is what the gate asks of the reader too. */}
          <div className="relative">
            <Owl mood="thinking" size={72} eager />
            <Sparkle size={12} className="absolute -top-1 -right-1.5 text-brand" />
            <Sparkle size={8} delay={1.1} className="absolute -bottom-0.5 -left-2 text-owl-eye" />
          </div>
          <button type="button" onClick={onOpen} className="btn-brand press">
            Show solution
          </button>
        </div>
      </div>
    </div>
  )
}
