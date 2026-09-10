/**
 * Which theme the app is in, and how it gets applied.
 *
 * Three states rather than two. `system` follows the operating system and is
 * the default, because a visitor who has set their machine to dark has already
 * told us what they want; `light` and `dark` are an explicit override of that.
 *
 * The choice lives under its own localStorage key rather than inside the
 * `oop-arena.v1` store. That store is one JSON blob that storage.ts parses, and
 * the theme has to be readable by the four line script in index.html that runs
 * before the first paint. Duplicating the parse there to avoid one extra key
 * would be the worse trade.
 */
import { SYNTAX, TOKEN_IDS } from './syntaxPalette'
import type { ThemeName } from './syntaxPalette'

export type ThemeChoice = 'system' | 'light' | 'dark'

/** Kept in step with the inline script in index.html. */
export const THEME_KEY = 'oop-arena.theme'

const CHOICES: ThemeChoice[] = ['system', 'light', 'dark']

export const THEME_LABEL: Record<ThemeChoice, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

export function readChoice(): ThemeChoice {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    if (raw && (CHOICES as string[]).includes(raw)) return raw as ThemeChoice
  } catch {
    // A browser with site data blocked throws on the getter itself. Falling
    // back to system is right: it is the default anyway.
  }
  return 'system'
}

export function writeChoice(choice: ThemeChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, choice)
  } catch {
    // Nothing to do. The choice still applies for this page.
  }
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

/** What `choice` actually resolves to right now. */
export function resolveTheme(choice: ThemeChoice): ThemeName {
  if (choice === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return choice
}

/**
 * Puts the choice on the document.
 *
 * Two mechanisms, each in its natural place. `data-theme` drives the whole
 * stylesheet, and it is absent for `system` so the `prefers-color-scheme` block
 * in index.css is what answers. The `hl-` custom properties are stamped from
 * here because Monaco needs the same values as literals and TypeScript is the
 * only place both consumers can read one copy.
 */
export function applyTheme(choice: ThemeChoice): ThemeName {
  const resolved = resolveTheme(choice)
  const root = document.documentElement

  if (choice === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', choice)

  const palette = SYNTAX[resolved]
  for (const id of TOKEN_IDS) {
    root.style.setProperty(`--hl-${id}`, palette[id])
  }

  // Lets the browser paint its own furniture, form controls and the scrollbar
  // included, in the matching mode.
  root.style.colorScheme = resolved

  return resolved
}

/**
 * Calls back whenever the operating system flips, so a session left on
 * `system` follows along without a reload. Returns the unsubscribe.
 */
export function watchSystemTheme(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** The next choice in the cycle, for a single button toggle. */
export function nextChoice(choice: ThemeChoice): ThemeChoice {
  return CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length]
}

/* ---------- the store ---------- */

/**
 * One writer, several readers. The toggle in the navbar sets the choice and
 * both editors have to follow, so this is app wide state.
 *
 * Shaped the same way src/lib/storage.ts is, and read through
 * src/hooks/useTheme.ts with useSyncExternalStore, so there is one pattern for
 * external state in this codebase rather than two.
 */
let choice: ThemeChoice = 'system'
let resolved: ThemeName = 'light'
const listeners = new Set<() => void>()

function announce(): void {
  for (const listener of listeners) listener()
}

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function getChoice(): ThemeChoice {
  return choice
}

export function getResolvedTheme(): ThemeName {
  return resolved
}

export function setChoice(next: ThemeChoice): void {
  if (next === choice) return
  choice = next
  writeChoice(next)
  resolved = applyTheme(next)
  announce()
}

/**
 * Reads the stored choice, applies it, and starts following the system.
 *
 * The inline script in index.html has already stamped `data-theme` so the first
 * paint is correct. This is what puts the same value into the store and the
 * `hl-` properties, and it is called once from src/main.tsx.
 */
export function initTheme(): () => void {
  choice = readChoice()
  resolved = applyTheme(choice)
  return watchSystemTheme(() => {
    if (choice !== 'system') return
    const next = resolveTheme('system')
    if (next === resolved) return
    resolved = applyTheme('system')
    announce()
  })
}
