import type { ReactNode } from 'react'

/**
 * Line icons for the lobby and the join page. Stroke only, in currentColor, so
 * each one takes the colour of the text beside it in either theme.
 */

const BASE = 'shrink-0'

function Svg({ size, className = '', children }: { size: number; className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`${BASE} ${className}`}
    >
      {children}
    </svg>
  )
}

type IconProps = { size?: number; className?: string }

export function ArrowIcon({ size = 16, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 8h9.5M8.5 4l4 4-4 4" />
    </Svg>
  )
}

export function ScreenIcon({ size = 14, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <rect x="1.8" y="2.8" width="12.4" height="8.4" rx="1.6" />
      <path d="M5.5 13.5h5M8 11.2v2.3" />
    </Svg>
  )
}

export function AlertIcon({ size = 15, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 5v3.4M8 10.9v.1" />
    </Svg>
  )
}
