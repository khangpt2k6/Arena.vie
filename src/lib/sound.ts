/**
 * Key and click sounds, synthesised rather than loaded.
 *
 * Two short blips through the Web Audio API, which is a few hundred bytes of
 * code against a few hundred kilobytes of audio files, loads nothing over the
 * network, and lets the pitch move slightly per keystroke so a fast typist
 * does not hear the same sample forty times a second.
 *
 * On by default, and that is safe rather than rude: a browser refuses to start
 * an AudioContext until the page has been interacted with, so the first sound
 * can only ever land on the visitor's own first click or keypress. Nothing
 * makes noise at a page someone has just opened and not touched.
 *
 * The choice lives under its own localStorage key for the same reason the
 * theme does: it is read on the first render, before anything parses the
 * `oop-arena.v1` blob.
 */

export const SOUND_KEY = 'oop-arena.sound'

/** Peak gain per blip. Low on purpose: this is texture, not an alert. */
const KEY_GAIN = 0.035
const CLICK_GAIN = 0.05

/** Two keystrokes closer together than this share one blip. */
const MIN_GAP_MS = 14

let context: AudioContext | null = null
let lastAt = 0

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    if (!context) context = new Ctor()
    // Created before the first gesture, or suspended when a tab was hidden.
    if (context.state === 'suspended') void context.resume()
    return context
  } catch {
    // Autoplay policy, a locked down browser, or no audio device at all.
    return null
  }
}

/**
 * One short falling blip.
 *
 * The envelope matters more than the waveform: a couple of milliseconds of
 * attack and an exponential decay reads as a click, while a square start reads
 * as a beep and gets old within a paragraph.
 */
function blip(frequency: number, seconds: number, peak: number): void {
  const ctx = audio()
  if (!ctx) return

  const now = ctx.currentTime
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(frequency, now)
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.55, now + seconds)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(peak, now + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)

  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(now)
  oscillator.stop(now + seconds + 0.02)
}

export function playKey(): void {
  if (!enabled) return
  const now = Date.now()
  if (now - lastAt < MIN_GAP_MS) return
  lastAt = now
  // A little jitter so a held key does not sound like a fire alarm.
  blip(1650 + Math.random() * 260, 0.022, KEY_GAIN)
}

export function playClick(): void {
  if (!enabled) return
  lastAt = Date.now()
  blip(820, 0.035, CLICK_GAIN)
}

/* ---------- the store ---------- */

function read(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

let enabled = read()
const listeners = new Set<() => void>()

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function isEnabled(): boolean {
  return enabled
}

export function setEnabled(next: boolean): void {
  if (next === enabled) return
  enabled = next
  try {
    if (next) localStorage.removeItem(SOUND_KEY)
    else localStorage.setItem(SOUND_KEY, 'off')
  } catch {
    // The choice still holds for this page.
  }
  // Turning it on is a click, so answer that click. It also unlocks the
  // AudioContext, which is why nothing is heard before this point.
  if (next) playClick()
  for (const listener of listeners) listener()
}

/**
 * Sounds every click on anything clickable, from one listener on the document.
 *
 * A prop threaded through thirty components would be the alternative, and it
 * would be thirty places to forget. This runs in the capture phase so a
 * handler that stops propagation still gets its click heard, and it ignores
 * anything that is disabled or is not a control.
 */
export function listenForClicks(): () => void {
  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null
    const control = target?.closest?.('button, a[href], [role="button"], summary')
    if (!control || control.hasAttribute('disabled')) return
    playClick()
  }
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
