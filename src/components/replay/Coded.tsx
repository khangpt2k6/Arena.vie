/** Text with `code` in backticks, which is how Rook's notes and the engine word things. */
export function Coded({ text }: { text: string }) {
  return text.split('`').map((part, index) =>
    index % 2 ? (
      <code key={index} className="rounded bg-ink/[0.06] px-1 py-px font-mono text-[0.92em] text-ink">
        {part}
      </code>
    ) : (
      part
    ),
  )
}
