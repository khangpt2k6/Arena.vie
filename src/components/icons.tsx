/**
 * Tab icons. Each one carries its own colour so a tab is recognisable before
 * the label is read, the way a toolbar of familiar icons works.
 *
 * The fills are an alpha of the stroke hue rather than a pastel of it. A pastel
 * is a near white colour, which reads as a glowing blob on a dark card; an
 * alpha composites over whatever is behind it, so the same value lands on the
 * pastel over a white card and on a dark tint over a dark one. That is why
 * there is no second set of icon colours for the dark theme.
 *
 * The strokes keep their hue in both themes. They are decorative and marked
 * aria-hidden, the label next to them carries the meaning, and a hue that
 * shifted per theme would cost eight token pairs to recognise nothing new.
 */

interface IconProps {
  className?: string
}

const BASE = 'h-[15px] w-[15px] shrink-0'

export function DescriptionIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <rect x="2.5" y="1.5" width="11" height="13" rx="1.5" fill="rgb(59 130 246 / 0.18)" stroke="#3b82f6" />
      <path
        d="M5 5h6M5 8h6M5 11h3.5"
        stroke="#3b82f6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function RoadmapIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <path d="M8 1.5 14.5 5 8 8.5 1.5 5 8 1.5Z" fill="rgb(139 92 246 / 0.18)" stroke="#8b5cf6" strokeLinejoin="round" />
      <path d="m1.5 8.5 6.5 3.5 6.5-3.5" stroke="#8b5cf6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m1.5 11.8 6.5 3.5 6.5-3.5" stroke="#c4b5fd" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function HintIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <path
        d="M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.7.6 1.1v.2h4v-.2c0-.4.2-.8.6-1.1A4.5 4.5 0 0 0 8 1.5Z"
        fill="rgb(245 158 11 / 0.18)"
        stroke="#f59e0b"
        strokeLinejoin="round"
      />
      <path d="M6.3 13h3.4M7 14.5h2" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export function SolutionIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <path d="M6.5 1.5v4L2.8 12a1.6 1.6 0 0 0 1.4 2.5h7.6a1.6 1.6 0 0 0 1.4-2.5L9.5 5.5v-4" fill="rgb(13 148 136 / 0.18)" stroke="#0d9488" strokeLinejoin="round" />
      <path d="M5.5 1.5h5" stroke="#0d9488" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="7" cy="11" r="1" fill="#0d9488" />
      <circle cx="9.6" cy="12.4" r="0.8" fill="#0d9488" />
    </svg>
  )
}

export function TestcaseIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <rect x="1.8" y="2.2" width="12.4" height="11.6" rx="2" fill="rgb(5 150 105 / 0.18)" stroke="#059669" />
      <path
        d="m4.8 8.2 2 2 4.4-4.4"
        stroke="#059669"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ResultIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="rgb(2 132 199 / 0.18)" stroke="#0284c7" />
      <path
        d="m4.5 6 2 2-2 2M8.5 10h3"
        stroke="#0284c7"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function AnalysisIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="rgb(147 51 234 / 0.18)" stroke="#9333ea" />
      <path
        d="M5 11V7.5M8 11V4.8M11 11V9"
        stroke="#9333ea"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function SubmissionsIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <path
        d="M8 2.5a5.5 5.5 0 1 1-5.2 7.3"
        stroke="#ea580c"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="M2.2 6.2 2.6 9.6l3.3-.9" stroke="#ea580c" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 5.3V8l1.9 1.2" stroke="#ea580c" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function VisualizeIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" className={`${BASE} ${className}`} fill="none" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="rgb(13 148 136 / 0.18)" stroke="#0d9488" />
      <path d="M4 10.5 6.3 7.6l2.1 1.7L12 5.2" stroke="#0d9488" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="5.2" r="1.3" fill="#0d9488" />
    </svg>
  )
}
