import { useSyncExternalStore } from 'react'
import { getChoice, getResolvedTheme, subscribe } from '../lib/theme'
import type { ThemeChoice } from '../lib/theme'
import type { ThemeName } from '../lib/syntaxPalette'

/** What the user picked: system, light or dark. */
export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, getChoice, getChoice)
}

/**
 * What that currently resolves to. A session left on `system` sees this flip
 * when the operating system does, without a reload.
 */
export function useResolvedTheme(): ThemeName {
  return useSyncExternalStore(subscribe, getResolvedTheme, getResolvedTheme)
}
