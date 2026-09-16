/**
 * The animals that stand in for an empty list.
 *
 * An empty state is a page telling you it has nothing, and the usual fix is a
 * grey icon in a rounded square, which tells you nothing either. A drawn animal
 * does the same job and reads as somebody having been here, so the blank screen
 * stops feeling like a failed request.
 *
 * They are the duck's family, not a stock set. Same thick ink outline, same
 * white fill, one warm accent, so a cat next to the duck on the run panel looks
 * like it came from the same hand. Anything fetched from an image site would
 * not, and would also drag a licence and a couple of hundred kilobytes behind
 * it. See DuckMascot for the longer version of that argument.
 *
 * Motion is the smallest thing that still reads. The cat breathes and its zeds
 * drift off; nothing here loops fast enough to pull the eye away from the copy
 * underneath, which is the part the reader actually needs. All of it stops at
 * the reduced motion block in index.css.
 */

/** Asleep, curled, on the page that has nothing to show yet. */
export function SleepingCat({ size = 112, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 128 96"
      width={size}
      height={(size * 96) / 128}
      className={`critter critter-cat ${className}`}
      role="img"
      aria-label="A sleeping cat"
    >
      <ellipse cx="56" cy="80" rx="44" ry="5" fill="currentColor" opacity="0.18" />

      {/* The zeds sit outside the breathing group so their drift does not
          inherit the chest, which would make them wobble on the way up. */}
      <g className="critter-zzz" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
        <path className="zzz-a" d="M96 30 L106 30 L96 42 L106 42" />
        <path className="zzz-b" d="M108 16 L115 16 L108 25 L115 25" />
        <path className="zzz-c" d="M117 5 L122 5 L117 11 L122 11" />
      </g>

      <g className="critter-breathe" fill="none" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M66 33 L63 21 L75 27 Z" fill="#ffffff" strokeWidth="4.5" />
        <path d="M84 28 L92 19 L91 33 Z" fill="#ffffff" strokeWidth="4.5" />

        <path
          d="M18 74 C9 66 10 50 22 42 C34 33 50 31 62 35 C68 27 82 26 89 34 C97 43 95 57 87 64 C92 68 94 71 93 74 Z"
          fill="#ffffff"
        />

        <path d="M20 76 C36 84 58 84 70 76 C76 72 81 73 82 78" />
        <path d="M74 46 C77 49 81 49 84 46" strokeWidth="4" />
        <path d="M88 50 C90 52 90 54 88 55" stroke="#ff7a00" strokeWidth="4" />
        <path d="M86 56 L99 54" strokeWidth="2.5" />
        <path d="M86 59 L98 62" strokeWidth="2.5" />
      </g>
    </svg>
  )
}
