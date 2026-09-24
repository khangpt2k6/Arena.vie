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

export function CopyIcon({ size = 15, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
      <path d="M10.5 5.5V4.3A1.8 1.8 0 0 0 8.7 2.5H4.3a1.8 1.8 0 0 0-1.8 1.8v4.4a1.8 1.8 0 0 0 1.8 1.8h1.2" />
    </Svg>
  )
}

export function CheckIcon({ size = 15, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
    </Svg>
  )
}

export function BookIcon({ size = 15, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <path d="M8 4.2c-1.3-1-3-1.4-5.5-1.2v9.6c2.5-.2 4.2.2 5.5 1.2 1.3-1 3-1.4 5.5-1.2V3c-2.5-.2-4.2.2-5.5 1.2Z" />
      <path d="M8 4.2v9.6" />
    </Svg>
  )
}

export function ClockIcon({ size = 15, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 4.8V8l2.2 1.4" />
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

export function KeyIcon({ size = 14, className }: IconProps) {
  return (
    <Svg size={size} className={className}>
      <circle cx="5.5" cy="10.5" r="3" />
      <path d="m7.7 8.3 5.3-5.3M11 5l1.6 1.6M9.4 6.6l1.3 1.3" />
    </Svg>
  )
}
