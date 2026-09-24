import { useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type * as Y from 'yjs'
import { readTimeline, recordEvent } from './recorder'
import type { EventDetail } from './recorder'

/**
 * Proctoring for a candidate's seat, and the interviewer's live view of it.
 *
 * All of this runs in the candidate's own browser, so someone with devtools
 * and the will to use them can switch it off. What it does is make the honest
 * path the easy one and put every step off it on the record: leaving the tab,
 * leaving fullscreen, pasting in text the room never saw, trying to close the
 * page. Each of those is a row in the timeline and a line on the interviewer's
 * screen the moment it happens.
 *
 * The interviewer's own seat is never proctored. They are the one reading the
 * flags, and they need their other tabs.
 */

export const PROCTOR_EVENT = 'proctor'

export type FlagKind =
  | 'left_tab'
  | 'lost_focus'
  | 'fullscreen_exit'
  | 'paste_blocked'
  | 'copy_blocked'
  | 'drop_blocked'
  | 'devtools_blocked'
  | 'shortcut_blocked'
  | 'nav_blocked'
  | 'leave_attempt'
  | 'multi_screen'

export const FLAG_KINDS: ReadonlySet<string> = new Set<FlagKind>([
  'left_tab',
  'lost_focus',
  'fullscreen_exit',
  'paste_blocked',
  'copy_blocked',
  'drop_blocked',
  'devtools_blocked',
  'shortcut_blocked',
  'nav_blocked',
  'leave_attempt',
  'multi_screen',
])

type Signal =
  | { type: 'flag'; from: string; name: string; kind: FlagKind; detail: EventDetail }
  | { type: 'away'; from: string; name: string; reason: 'tab' | 'window' }
  | { type: 'back'; from: string }

/**
 * A blur shorter than this is a click on a notification or the taskbar, not a
 * trip somewhere else. Leaving the tab is flagged however short it was.
 */
const MIN_AWAY_MS = 800

/** One line per kind per this long, so a held key is one flag and not forty. */
const REPEAT_MS = 4000

function seconds(ms: number): string {
  const total = Math.max(1, Math.round(ms / 1000))
  if (total < 60) return `${total} s`
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return rest ? `${minutes} min ${rest} s` : `${minutes} min`
}

/**
 * What a flag says, without a subject, so the room can put a name in front of
 * it and the review page can capitalise it.
 */
export function describeFlag(kind: string, detail: Record<string, unknown>): string {
  const num = (key: string) => Number(detail[key] ?? 0)
  switch (kind) {
    case 'left_tab':
      return `switched away from the room for ${seconds(num('ms'))}`
    case 'lost_focus':
      return `moved to another window for ${seconds(num('ms'))}`
    case 'fullscreen_exit':
      return 'left fullscreen'
    case 'paste_blocked':
      return `tried to paste ${num('chars')} characters from outside the room`
    case 'copy_blocked':
      return `tried to copy ${num('chars')} characters out of the room`
    case 'drop_blocked':
      return 'tried to drop text in from outside the room'
    case 'devtools_blocked':
      return 'tried to open the developer tools'
    case 'shortcut_blocked':
      return `pressed ${String(detail.key ?? 'a browser shortcut')}, which is blocked`
    case 'nav_blocked':
      return 'tried to leave for another page'
    case 'leave_attempt':
      return 'tried to close or reload the room'
    case 'multi_screen':
      return 'has a second display connected'
    default:
      return kind.replace(/_/g, ' ')
  }
}

// ---- quiet windows ----------------------------------------------------------

/**
 * A camera permission prompt takes focus from the page, and it is the room
 * asking for it, so it must not read as the candidate leaving. RoomVideo wraps
 * each getUserMedia call in this.
 */
let asking = 0
let graceUntil = 0

export async function whileAsking<T>(work: () => Promise<T>): Promise<T> {
  asking += 1
  try {
    return await work()
  } finally {
    asking -= 1
    graceUntil = Date.now() + 1500
  }
}

const quiet = () => asking > 0 || Date.now() < graceUntil

// ---- the candidate's side ---------------------------------------------------

interface KeyboardLock {
  keyboard?: { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void }
}

/**
 * Fullscreen, then the keyboard.
 *
 * Keyboard Lock only works in fullscreen, and there it hands the page the
 * shortcuts the browser would otherwise keep: Ctrl+T, Ctrl+W, Ctrl+Tab, and
 * Escape, which then has to be held down to leave. Chromium only; elsewhere
 * the call is missing and fullscreen is the whole of it.
 */
async function enterFullscreen(): Promise<boolean> {
  if (!document.fullscreenEnabled) return false
  if (!document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      return false
    }
  }
  try {
    await (navigator as Navigator & KeyboardLock).keyboard?.lock?.()
  } catch {
    // Not fatal: fullscreen is still on.
  }
  return true
}

function leaveFullscreen() {
  ;(navigator as Navigator & KeyboardLock).keyboard?.unlock?.()
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
}

function hasSecondScreen(): boolean {
  return Boolean((window.screen as Screen & { isExtended?: boolean }).isExtended)
}

function shortcutName(event: KeyboardEvent): string {
  const parts: string[] = []
  if (event.ctrlKey) parts.push('Ctrl')
  if (event.metaKey) parts.push('Cmd')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  parts.push(event.key.length === 1 ? event.key.toUpperCase() : event.key)
  return parts.join('+')
}

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

/** Devtools and the page inspector: F12, Ctrl+Shift+I/J/C, Cmd+Option+I/J/C. */
function isDevtools(event: KeyboardEvent, key: string): boolean {
  if (event.key === 'F12') return true
  const chord = MAC ? event.metaKey && event.altKey : event.ctrlKey && event.shiftKey
  return chord && ['i', 'j', 'c'].includes(key)
}

/**
 * New tab, new window, close, reload, next tab. Most of these only reach the
 * page while the keyboard is locked. The modifier follows the platform because
 * Ctrl+N and Ctrl+T on a Mac are the editor's own cursor keys.
 */
function isEscape(event: KeyboardEvent, key: string): boolean {
  const mod = MAC ? event.metaKey : event.ctrlKey
  if (event.key === 'F5') return true
  if (mod && ['t', 'n', 'w', 'r'].includes(key)) return true
  if (event.ctrlKey && (event.key === 'Tab' || event.key === 'PageUp' || event.key === 'PageDown')) {
    return true
  }
  return false
}

const norm = (value: string) => value.replace(/\r\n/g, '\n')

/** Where copying is part of the work: the editor and the room's own inputs. */
function inWorkspace(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('.monaco-editor, input, textarea'))
}

function selectedIn(target: EventTarget | null): string {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    const start = target.selectionStart ?? 0
    const end = target.selectionEnd ?? 0
    return target.value.slice(start, end)
  }
  return window.getSelection()?.toString() ?? ''
}

export type ProctorPhase = 'off' | 'intro' | 'active'

export interface Proctor {
  phase: ProctorPhase
  /** Fullscreen is required and is not on. The room stays covered until it is. */
  needsFullscreen: boolean
  /** A departure the candidate has to acknowledge before carrying on. */
  warning: string | null
  /** Flags raised from this seat since the tab opened. */
  flags: number
  begin: () => Promise<void>
  resume: () => Promise<void>
}

interface ProctorOptions {
  enabled: boolean
  roomId: string
  userId: string
  name: string
  channel: RealtimeChannel | null
  text: Y.Text | null
  /** A short line for a flag that does not deserve a dialog. */
  onNotice: (text: string) => void
}

export function useProctor({
  enabled,
  roomId,
  userId,
  name,
  channel,
  text,
  onNotice,
}: ProctorOptions): Proctor {
  const [started, setStarted] = useState(false)
  // Set once begin() learns whether fullscreen can be had here at all. An
  // embedded frame or an iPhone cannot, and demanding it there would leave the
  // room covered for good.
  const [fullscreenRequired, setFullscreenRequired] = useState(false)
  const [fullscreen, setFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )
  const [warning, setWarning] = useState<string | null>(null)
  const [flags, setFlags] = useState(0)

  // Read from listeners installed once per session, so they always see the
  // current channel and document without being torn down on every render.
  const live = useRef({ channel, text, name, onNotice })
  live.current = { channel, text, name, onNotice }

  const active = enabled && started

  useEffect(() => {
    if (!enabled) return
    const read = () => setFullscreen(Boolean(document.fullscreenElement))
    read()
    document.addEventListener('fullscreenchange', read)
    return () => document.removeEventListener('fullscreenchange', read)
  }, [enabled])

  useEffect(() => {
    if (!active) return

    const send = (signal: Signal) => {
      void live.current.channel?.send({ type: 'broadcast', event: PROCTOR_EVENT, payload: signal })
    }

    const lastAt = new Map<FlagKind, number>()
    let lastAwayFlag = 0
    const flag = (kind: FlagKind, detail: EventDetail = {}) => {
      const now = Date.now()
      const episode = kind === 'left_tab' || kind === 'lost_focus'
      if (!episode && now - (lastAt.get(kind) ?? 0) < REPEAT_MS) return
      lastAt.set(kind, now)
      if (episode) lastAwayFlag = now
      recordEvent(roomId, userId, kind, detail)
      send({ type: 'flag', from: userId, name: live.current.name, kind, detail })
      setFlags((prior) => prior + 1)
    }

    // ---- leaving the room -------------------------------------------------

    let awaySince: number | null = null
    let reason: 'tab' | 'window' = 'window'
    let announced = false
    let announceTimer = 0
    // The close-page dialog takes focus too, and it has its own flag.
    let confirmingLeave = false

    const goAway = (why: 'tab' | 'window') => {
      if (awaySince !== null) {
        if (why === 'tab') reason = 'tab'
        return
      }
      if (quiet() || confirmingLeave) return
      awaySince = Date.now()
      reason = why
      announced = false
      // Live to the interviewer only once it is clearly a real departure.
      announceTimer = window.setTimeout(() => {
        announced = true
        send({ type: 'away', from: userId, name: live.current.name, reason })
      }, MIN_AWAY_MS)
    }

    const comeBack = () => {
      if (awaySince === null) return
      if (document.visibilityState === 'hidden' || !document.hasFocus()) return
      const ms = Date.now() - awaySince
      awaySince = null
      window.clearTimeout(announceTimer)
      if (announced) send({ type: 'back', from: userId })
      if (reason === 'window' && ms < MIN_AWAY_MS) return
      flag(reason === 'tab' ? 'left_tab' : 'lost_focus', { ms })
      setWarning(
        `You were away from the room for ${seconds(ms)}. That was recorded, and the interviewer saw it as it happened.`,
      )
    }

    const onVisibility = () => (document.hidden ? goAway('tab') : comeBack())
    const onBlur = () => goAway('window')
    const onFocus = () => {
      confirmingLeave = false
      comeBack()
    }

    // Chromium drops element fullscreen on a tab switch, so the switch would
    // otherwise be two flags. The exit is held for a moment and dropped if it
    // turns out to be part of a departure already on the record.
    let exitTimer = 0
    const onFullscreen = () => {
      if (document.fullscreenElement || quiet()) return
      window.clearTimeout(exitTimer)
      exitTimer = window.setTimeout(() => {
        if (document.fullscreenElement) return
        if (awaySince !== null || Date.now() - lastAwayFlag < 1500) return
        flag('fullscreen_exit')
      }, 400)
    }

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      confirmingLeave = true
      flag('leave_attempt')
      event.preventDefault()
      // Still what Chromium reads to decide whether to ask.
      event.returnValue = ''
    }

    // ---- other pages ------------------------------------------------------

    const blockLink = (event: MouseEvent) => {
      const target = event.target as Element | null
      // A statement's own copy button writes straight to the clipboard, and
      // what it copies is the room's, so it has to paste back in.
      const copyButton = target?.closest?.('button.code-copy')
      if (copyButton) {
        remember(copyButton.closest('.code-block')?.querySelector('pre')?.textContent ?? '')
        return
      }
      const anchor = target?.closest?.('a[href]')
      if (!anchor) return
      event.preventDefault()
      event.stopImmediatePropagation()
      flag('nav_blocked', { href: anchor.getAttribute('href') })
      live.current.onNotice('Links out of the room are off. Use Leave in the top bar when you are done.')
    }

    // A second entry for the same address, so Back lands on the room again
    // instead of leaving it. The router sees the same path and stays put.
    window.history.pushState(window.history.state, '', window.location.href)
    const onPopState = () => {
      window.history.pushState(window.history.state, '', window.location.href)
      flag('nav_blocked', { href: 'back' })
      live.current.onNotice('Back is off while the interview runs. Use Leave in the top bar when you are done.')
    }

    // ---- the clipboard ----------------------------------------------------

    // Everything copied inside the room, so moving your own code around still
    // works. Anything else arriving by paste came from somewhere the room
    // cannot see.
    const copied: string[] = []
    const remember = (value: string) => {
      if (!value.trim()) return
      copied.push(norm(value))
      if (copied.length > 30) copied.shift()
    }

    const onCopyGate = (event: ClipboardEvent) => {
      if (inWorkspace(event.target)) return
      const chars = selectedIn(event.target).length
      if (!chars) return
      event.preventDefault()
      event.stopImmediatePropagation()
      flag('copy_blocked', { chars })
      live.current.onNotice('Copying the problem out of the room is off.')
    }

    // After the editor has put its own text on the clipboard.
    const onCopyAfter = (event: ClipboardEvent) => {
      if (!inWorkspace(event.target)) return
      remember(event.clipboardData?.getData('text/plain') || selectedIn(event.target))
    }

    const onPaste = (event: ClipboardEvent) => {
      const value = norm(event.clipboardData?.getData('text/plain') ?? '')
      if (!value.trim()) return
      const doc = norm(live.current.text?.toString() ?? '')
      if (copied.includes(value) || doc.includes(value)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      flag('paste_blocked', { chars: value.length })
      live.current.onNotice('Pasting from outside the room is off. Code copied inside the room still pastes.')
    }

    let dragging = false
    const onDragStart = () => {
      dragging = true
    }
    const onDragEnd = () => {
      dragging = false
    }
    const onDrop = (event: DragEvent) => {
      if (dragging) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (event.dataTransfer?.types.includes('text/plain')) flag('drop_blocked')
    }

    // ---- the keyboard -----------------------------------------------------

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const devtools = isDevtools(event, key)
      if (!devtools && !isEscape(event, key)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (devtools) {
        flag('devtools_blocked', { key: shortcutName(event) })
      } else {
        flag('shortcut_blocked', { key: shortcutName(event) })
      }
    }

    // The native menu is where Inspect lives. The editor opens its own menu
    // and cancels this event first, so it still works there.
    const onContextMenu = (event: MouseEvent) => {
      if (!event.defaultPrevented) event.preventDefault()
    }

    // ---- the desk ---------------------------------------------------------

    const screen = window.screen as Screen & EventTarget
    const onScreen = () => {
      if (hasSecondScreen()) flag('multi_screen')
    }
    onScreen()

    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('fullscreenchange', onFullscreen)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('popstate', onPopState)
    window.addEventListener('click', blockLink, true)
    window.addEventListener('auxclick', blockLink, true)
    window.addEventListener('copy', onCopyGate, true)
    window.addEventListener('cut', onCopyGate, true)
    window.addEventListener('copy', onCopyAfter)
    window.addEventListener('cut', onCopyAfter)
    window.addEventListener('paste', onPaste, true)
    window.addEventListener('dragstart', onDragStart, true)
    window.addEventListener('dragend', onDragEnd, true)
    window.addEventListener('drop', onDrop, true)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('contextmenu', onContextMenu)
    screen.addEventListener?.('change', onScreen)

    return () => {
      window.clearTimeout(announceTimer)
      window.clearTimeout(exitTimer)
      if (announced && awaySince !== null) send({ type: 'back', from: userId })
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('fullscreenchange', onFullscreen)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('click', blockLink, true)
      window.removeEventListener('auxclick', blockLink, true)
      window.removeEventListener('copy', onCopyGate, true)
      window.removeEventListener('cut', onCopyGate, true)
      window.removeEventListener('copy', onCopyAfter)
      window.removeEventListener('cut', onCopyAfter)
      window.removeEventListener('paste', onPaste, true)
      window.removeEventListener('dragstart', onDragStart, true)
      window.removeEventListener('dragend', onDragEnd, true)
      window.removeEventListener('drop', onDrop, true)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('contextmenu', onContextMenu)
      screen.removeEventListener?.('change', onScreen)
    }
  }, [active, roomId, userId])

  // Out of the room, out of fullscreen: leaving should hand the screen back.
  useEffect(() => {
    if (!active) return
    return () => leaveFullscreen()
  }, [active])

  const begin = async () => {
    const ok = await enterFullscreen()
    setFullscreenRequired(ok)
    setStarted(true)
  }

  const resume = async () => {
    if (fullscreenRequired) await enterFullscreen()
    setWarning(null)
  }

  return {
    phase: !enabled ? 'off' : started ? 'active' : 'intro',
    needsFullscreen: active && fullscreenRequired && !fullscreen,
    warning: active ? warning : null,
    flags,
    begin,
    resume,
  }
}

// ---- the interviewer's side -------------------------------------------------

export interface Watched {
  flags: number
  /** Set while the candidate is somewhere else right now. */
  away: 'tab' | 'window' | null
}

interface WatchOptions {
  enabled: boolean
  roomId: string
  channel: RealtimeChannel | null
  onFlag: (from: string, name: string, line: string) => void
}

// supabase-js has no way to take a broadcast handler off a channel, so each
// channel is bound once and the handler it calls is swapped instead. Binding
// again on every effect run would count every flag twice under StrictMode.
const watched = new WeakSet<RealtimeChannel>()

export function useProctorWatch({
  enabled,
  roomId,
  channel,
  onFlag,
}: WatchOptions): Record<string, Watched> {
  const [seats, setSeats] = useState<Record<string, Watched>>({})

  const handle = useRef<(signal: Signal) => void>(() => {})
  handle.current = (signal: Signal) => {
    if (!enabled) return
    setSeats((prior) => {
      const held = prior[signal.from] ?? { flags: 0, away: null }
      const next: Watched =
        signal.type === 'flag'
          ? { ...held, flags: held.flags + 1 }
          : signal.type === 'away'
            ? { ...held, away: signal.reason }
            : { ...held, away: null }
      return { ...prior, [signal.from]: next }
    })
    if (signal.type === 'flag') {
      onFlag(signal.from, signal.name, describeFlag(signal.kind, signal.detail))
    } else if (signal.type === 'away') {
      onFlag(
        signal.from,
        signal.name,
        signal.reason === 'tab' ? 'left the room tab' : 'switched to another window',
      )
    }
  }

  useEffect(() => {
    if (!channel || watched.has(channel)) return
    watched.add(channel)
    channel.on('broadcast', { event: PROCTOR_EVENT }, ({ payload }) => {
      const signal = payload as Signal
      if (signal && typeof signal.from === 'string') handle.current(signal)
    })
  }, [channel])

  // A refreshed interviewer tab starts from what is already on the record,
  // not from zero. The timeline is readable by the owner and nobody else.
  useEffect(() => {
    if (!enabled || !roomId) return
    let live = true
    void readTimeline(roomId).then(
      (entries) => {
        if (!live) return
        const counts: Record<string, number> = {}
        for (const entry of entries) {
          if (entry.actor && FLAG_KINDS.has(entry.kind)) {
            counts[entry.actor] = (counts[entry.actor] ?? 0) + 1
          }
        }
        setSeats((prior) => {
          const next = { ...prior }
          for (const [actor, count] of Object.entries(counts)) {
            const held = next[actor] ?? { flags: 0, away: null }
            next[actor] = { ...held, flags: Math.max(held.flags, count) }
          }
          return next
        })
      },
      () => {
        // No history is the same as a clean one here.
      },
    )
    return () => {
      live = false
    }
  }, [enabled, roomId])

  return enabled ? seats : {}
}
