import { applyTheme } from '../lib/theme'
import type { HostContext } from './host'

const SIDES = ['top', 'right', 'bottom', 'left'] as const

/** Puts the card in the colours, the type and the room its host gives it. */
export function dress({ theme, styles, displayMode = 'inline', containerDimensions: size, safeAreaInsets }: HostContext): void {
  applyTheme(theme ?? 'system')
  const root = document.documentElement
  root.dataset.mode = displayMode

  const variables = styles?.variables ?? {}
  for (const [name, value] of Object.entries(variables)) if (name.startsWith('--') && value) root.style.setProperty(name, value)
  // Half a palette would clash with the other half, so it is all of the host's paper and ink or all of the site's.
  root.toggleAttribute('data-host-colors', Boolean(variables['--color-background-primary'] && variables['--color-text-primary']))

  const fonts = styles?.css?.fonts
  if (fonts && !document.getElementById('host-fonts')) {
    const sheet = document.createElement('style')
    sheet.id = 'host-fonts'
    sheet.textContent = fonts
    document.head.append(sheet)
  }

  const tall = size?.height ?? size?.maxHeight
  if (tall) root.style.setProperty('--room', `${tall}px`)
  else root.style.removeProperty('--room')
  for (const side of SIDES) root.style.setProperty(`--safe-${side}`, `${safeAreaInsets?.[side] ?? 0}px`)
}
