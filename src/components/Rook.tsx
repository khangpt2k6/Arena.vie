/**
 * Rook, the agent on the other side of an AI-assisted round: half chess piece,
 * half bird. The battlements are its crest. Drawn on a 32 unit grid so it
 * holds up at 14 pixels.
 */
export function Rook({ size = 32, className = '', title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* base, in the text colour: navy on a dark page would leave it standing on nothing */}
      <path d="M7 27.2c0-1.2 1-2.2 2.2-2.2h13.6c1.2 0 2.2 1 2.2 2.2v.6c0 .7-.5 1.2-1.2 1.2H8.200c-.7 0-1.200-.5-1.200-1.200v-.6Z" fill="var(--rook-base, var(--color-ink, #0a1338))" />
      {/* body */}
      <path d="M10.600 13.500h10.800l1.500 11.500H9.100l1.500-11.500Z" fill="var(--rook-body, #2350ff)" />
      {/* crest */}
      <path d="M7.400 4.400c0-.8.600-1.400 1.400-1.400h2.300c.8 0 1.400.6 1.400 1.400v1.500h2V4.400c0-.8.6-1.400 1.400-1.400h.2c.8 0 1.400.6 1.400 1.400v1.500h2V4.400c0-.8.6-1.400 1.400-1.400h2.300c.8 0 1.400.6 1.400 1.400v7.200c0 1.600-1.300 2.900-2.900 2.900h-11.400c-1.600 0-2.900-1.300-2.900-2.900V4.400Z" fill="var(--rook-body, #2350ff)" />
      {/* eye */}
      <circle cx="13.300" cy="10.200" r="2.700" fill="#fff" />
      <circle cx="13.900" cy="10.300" r="1.300" fill="var(--rook-deep, #0a1338)" />
      {/* beak */}
      <path d="M18.600 8.700c3.400-.3 6.700.9 9.400 2.900-3 1.500-6.300 2-9.400 1.300V8.700Z" fill="var(--rook-beak, #ffb22e)" />
    </svg>
  )
}
