import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type * as Y from 'yjs'
import { readTimeline, recordEvent } from './recorder'
import type { EventDetail } from './recorder'
import { fullscreenSupported, screenShareSupported } from './media'
import { TEMPLATE_ORIGIN } from './templates'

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
 *
 * Before any of it starts, the candidate goes through the setup check
 * (components/room/SetupCheck): the rules, then camera, microphone, screen and
 * fullscreen, each granted once. The camera and mic stream it ends with is
 * owned here from then on and lent to the call, so the candidate is never
 * asked twice and a camera that stops is noticed in one place.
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
  | 'screen_declined'
  | 'screen_partial'
  | 'screen_stopped'
  | 'automation'
  | 'injected'
  | 'camera_stopped'
  | 'mic_stopped'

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
  'screen_declined',
  'screen_partial',
  'screen_stopped',
  'automation',
  'injected',
  'camera_stopped',
  'mic_stopped',
])

/** What the setup check found, sent once when the candidate walks in. */
export interface SetupReport {
  camera: string
  mic: string
  /** 'unsupported' when the browser has no element fullscreen, iPhone Safari above all. */
  fullscreen: 'on' | 'unsupported'
  screen: 'on' | 'unsupported'
}

/** The timeline kind for a passed setup check. Not a flag: it is the clean start. */
export const SETUP_EVENT = 'setup_passed'

type Signal =
  | { type: 'flag'; from: string; name: string; kind: FlagKind; detail: EventDetail }
  | { type: 'away'; from: string; name: string; reason: 'tab' | 'window' }
  | { type: 'back'; from: string }
  // A low-rate screenshot of the candidate's whole screen, for the host panel.
  | { type: 'frame'; from: string; data: string }
  // Proof the candidate's tab is still watched. Silence means monitoring is off.
  // `setup` is set while they are still on the setup check, `camera` once in.
  | {
      type: 'beat'
      from: string
      name: string
      flags: number
      screen: boolean
      camera?: boolean
      setup?: boolean
    }
  | { type: 'ready'; from: string; name: string; report: SetupReport }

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
    case 'screen_declined':
      return 'declined to share their screen'
    case 'screen_partial':
      return 'shared a single window or tab instead of the whole screen'
    case 'screen_stopped':
      return 'stopped sharing their screen'
    case 'automation':
      return detail.reason === 'webdriver'
        ? 'is running the page through browser automation'
        : 'triggered an automation check'
    case 'injected':
      return `had ${num('chars')} characters appear without typing them`
    case 'camera_stopped':
      return 'had their camera stop'
    case 'mic_stopped':
      return 'had their microphone stop'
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
export async function enterFullscreen(): Promise<boolean> {
  if (!fullscreenSupported()) return false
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
  /** The whole screen is required and is not being shared. Same, room covered. */
  needsScreen: boolean
  /** The camera stopped mid interview. Same again, until it is back. */
  needsCamera: boolean
  /** Why bringing the camera back failed, if it did. */
  cameraError: string | null
  /** A departure the candidate has to acknowledge before carrying on. */
  warning: string | null
  /** Flags raised from this seat since the tab opened. */
  flags: number
  /** Whether the whole screen is being shared right now. */
  sharing: boolean
  /**
   * The camera and mic the setup check granted, lent to the call. Null until
   * the candidate is in. `mediaRevision` moves whenever a track on it is
   * swapped, since a stream says nothing when the page itself adds a track.
   */
  media: MediaStream | null
  mediaRevision: number
  /** Leave the setup check for the room, with what it granted. */
  enter: (media: MediaStream, report: SetupReport) => Promise<void>
  resume: () => Promise<void>
  /**
   * Ask for the whole screen. `quiet` is for the setup check, where saying no
   * is part of finding out and not yet a flag. Resolves to whether it worked.
   */
  shareScreen: (quiet?: boolean) => Promise<boolean>
  restoreCamera: () => Promise<void>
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

/** How often the candidate's screen is sampled for the host panel. */
const FRAME_MS = 3000
/** How wide a screen frame is sent, in CSS pixels. Small enough for broadcast. */
const FRAME_WIDTH = 640
/** How often the candidate says it is still being watched. */
const BEAT_MS = 2000
/**
 * A local insertion at least this large, arriving without the keystrokes to
 * account for it, is text put in by something other than the candidate typing.
 */
const INJECT_CHARS = 60
/** How long a character-producing keystroke counts toward an insertion. */
const KEY_WINDOW_MS = 2500

/** Whole-screen capture, told apart from a window or a single tab. */
async function captureScreen(): Promise<
  { ok: true; stream: MediaStream } | { ok: false; reason: 'declined' | 'partial' }
> {
  const media = navigator.mediaDevices as MediaDevices & {
    getDisplayMedia?: (c: DisplayMediaStreamOptions) => Promise<MediaStream>
  }
  if (!screenShareSupported() || !media.getDisplayMedia) return { ok: false, reason: 'declined' }
  let stream: MediaStream
  try {
    stream = await whileAsking(() =>
      media.getDisplayMedia!({
        video: { displaySurface: 'monitor' } as MediaTrackConstraints,
        audio: false,
      }),
    )
  } catch {
    return { ok: false, reason: 'declined' }
  }
  const surface = (stream.getVideoTracks()[0]?.getSettings() as { displaySurface?: string })
    ?.displaySurface
  // Undefined means the browser will not say, so it cannot be held against them.
  if (surface && surface !== 'monitor') {
    stream.getTracks().forEach((track) => track.stop())
    return { ok: false, reason: 'partial' }
  }
  return { ok: true, stream }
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
  // Screen sharing is required unless the browser has no getDisplayMedia at all.
  const [screenRequired, setScreenRequired] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [warning, setWarning] = useState<string | null>(null)
  const [flags, setFlags] = useState(0)
  const [media, setMedia] = useState<MediaStream | null>(null)
  const [mediaRevision, setMediaRevision] = useState(0)
  const [cameraLost, setCameraLost] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const mediaRef = useRef<MediaStream | null>(null)
  mediaRef.current = media

  // Read from listeners installed once per session, so they always see the
  // current channel and document without being torn down on every render.
  const live = useRef({ channel, text, name, onNotice })
  live.current = { channel, text, name, onNotice }

  const screenStream = useRef<MediaStream | null>(null)
  const flagsRef = useRef(0)
  const dedup = useRef(new Map<FlagKind, number>())
  const lastAwayFlag = useRef(0)
  const lastPaste = useRef(0)
  const active = enabled && started

  const emit = useCallback((signal: Signal) => {
    void live.current.channel?.send({ type: 'broadcast', event: PROCTOR_EVENT, payload: signal })
  }, [])

  /** Raise a flag: record it, tell the host, count it. Deduped by kind. */
  const raise = useCallback(
    (kind: FlagKind, detail: EventDetail = {}) => {
      const now = Date.now()
      const episode = kind === 'left_tab' || kind === 'lost_focus'
      if (!episode && now - (dedup.current.get(kind) ?? 0) < REPEAT_MS) return
      dedup.current.set(kind, now)
      if (episode) lastAwayFlag.current = now
      recordEvent(roomId, userId, kind, detail)
      emit({ type: 'flag', from: userId, name: live.current.name, kind, detail })
      flagsRef.current += 1
      setFlags(flagsRef.current)
    },
    [emit, roomId, userId],
  )

  useEffect(() => {
    if (!enabled) return
    const read = () => setFullscreen(Boolean(document.fullscreenElement))
    read()
    document.addEventListener('fullscreenchange', read)
    return () => document.removeEventListener('fullscreenchange', read)
  }, [enabled])

  useEffect(() => {
    if (!active) return

    // A page driven by Selenium, Puppeteer or Playwright says so here.
    if (navigator.webdriver) raise('automation', { reason: 'webdriver' })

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
        emit({ type: 'away', from: userId, name: live.current.name, reason })
      }, MIN_AWAY_MS)
    }

    const comeBack = () => {
      if (awaySince === null) return
      if (document.visibilityState === 'hidden' || !document.hasFocus()) return
      const ms = Date.now() - awaySince
      awaySince = null
      window.clearTimeout(announceTimer)
      if (announced) emit({ type: 'back', from: userId })
      if (reason === 'window' && ms < MIN_AWAY_MS) return
      raise(reason === 'tab' ? 'left_tab' : 'lost_focus', { ms })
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
        if (awaySince !== null || Date.now() - lastAwayFlag.current < 1500) return
        raise('fullscreen_exit')
      }, 400)
    }

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      confirmingLeave = true
      raise('leave_attempt')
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
      raise('nav_blocked', { href: anchor.getAttribute('href') })
      live.current.onNotice('Links out of the room are off. Use Leave in the top bar when you are done.')
    }

    // A second entry for the same address, so Back lands on the room again
    // instead of leaving it. The router sees the same path and stays put.
    window.history.pushState(window.history.state, '', window.location.href)
    const onPopState = () => {
      window.history.pushState(window.history.state, '', window.location.href)
      raise('nav_blocked', { href: 'back' })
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
      raise('copy_blocked', { chars })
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
      if (copied.includes(value) || doc.includes(value)) {
        // An allowed paste inserts a lot at once too, so the injection check
        // has to know it was a paste and not a machine typing.
        lastPaste.current = Date.now()
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
      raise('paste_blocked', { chars: value.length })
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
      if (event.dataTransfer?.types.includes('text/plain')) raise('drop_blocked')
    }

    // ---- the keyboard -----------------------------------------------------

    // A rolling count of keys that actually produce a character, so a large
    // insertion can be checked against the typing that supposedly made it.
    const strokes: number[] = []
    const countStroke = (event: KeyboardEvent) => {
      const produces =
        event.key.length === 1 || event.key === 'Enter' || event.key === 'Tab' || event.key === 'Backspace'
      if (!produces || event.ctrlKey || event.metaKey || event.altKey) return
      strokes.push(performance.now())
    }
    const recentStrokes = () => {
      const cut = performance.now() - KEY_WINDOW_MS
      while (strokes.length && strokes[0] < cut) strokes.shift()
      return strokes.length
    }

    const onKeyDown = (event: KeyboardEvent) => {
      countStroke(event)
      const key = event.key.toLowerCase()
      const devtools = isDevtools(event, key)
      if (!devtools && !isEscape(event, key)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (devtools) {
        raise('devtools_blocked', { key: shortcutName(event) })
      } else {
        raise('shortcut_blocked', { key: shortcutName(event) })
      }
    }

    // ---- text the candidate did not type ----------------------------------

    // Autotype helpers and AI assistants put their answer in by dispatching
    // input events or by execCommand, neither of which is a keystroke. A large
    // local insertion with almost no typing behind it, and not from a paste we
    // allowed, is that.
    const onText = (event: Y.YTextEvent, transaction: Y.Transaction) => {
      if (!transaction.local) return
      // A starter or template the room's own menu dropped in.
      if (transaction.origin === TEMPLATE_ORIGIN) return
      let inserted = 0
      for (const part of event.changes.delta) {
        if (typeof part.insert === 'string') inserted += part.insert.length
      }
      if (inserted < INJECT_CHARS) return
      if (Date.now() - lastPaste.current < 500) return
      // Real typing of this much text leaves a trail of keystrokes. A snippet
      // acceptance is a few keys for many characters, so the bar is generous:
      // only near-zero typing for a big insertion is called out.
      if (recentStrokes() >= Math.max(4, inserted / 8)) return
      raise('injected', { chars: inserted })
      setWarning(
        `${inserted} characters appeared without being typed. That was recorded and the interviewer was told.`,
      )
    }
    live.current.text?.observe(onText)

    // The native menu is where Inspect lives. The editor opens its own menu
    // and cancels this event first, so it still works there.
    const onContextMenu = (event: MouseEvent) => {
      if (!event.defaultPrevented) event.preventDefault()
    }

    // ---- the desk ---------------------------------------------------------

    const screen = window.screen as Screen & EventTarget
    const onScreen = () => {
      if (hasSecondScreen()) raise('multi_screen')
    }
    onScreen()

    // ---- proof it is still watching ---------------------------------------

    const beat = () =>
      emit({
        type: 'beat',
        from: userId,
        name: live.current.name,
        flags: flagsRef.current,
        screen: Boolean(screenStream.current),
        camera: Boolean(
          mediaRef.current?.getVideoTracks().some((track) => track.readyState === 'live'),
        ),
      })
    beat()
    const beatTimer = window.setInterval(beat, BEAT_MS)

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
      window.clearInterval(beatTimer)
      if (announced && awaySince !== null) emit({ type: 'back', from: userId })
      live.current.text?.unobserve(onText)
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
  }, [active, roomId, userId, raise, emit])

  // While the candidate is still on the setup check, the interviewer sees a
  // seat that is getting ready rather than one that has gone quiet.
  const intro = enabled && !started
  useEffect(() => {
    if (!intro) return
    const beat = () =>
      emit({
        type: 'beat',
        from: userId,
        name: live.current.name,
        flags: flagsRef.current,
        screen: false,
        setup: true,
      })
    beat()
    const timer = window.setInterval(beat, BEAT_MS)
    return () => window.clearInterval(timer)
  }, [intro, channel, emit, userId])

  // The camera and the mic, watched for as long as the candidate is in.
  // `ended` is what a track does when the device is unplugged, another app
  // takes it, or the permission is pulled from the address bar. Stopping it
  // from the page (leaving the room) fires nothing, so this never misfires
  // on the way out.
  useEffect(() => {
    if (!active || !media) return
    const tracks = media.getTracks().filter((track) => track.readyState === 'live')
    const onEnded = (event: Event) => {
      const track = event.target as MediaStreamTrack
      if (track.kind === 'video') {
        raise('camera_stopped', { label: track.label || null })
        setCameraLost(true)
      } else {
        raise('mic_stopped', { label: track.label || null })
      }
    }
    for (const track of tracks) track.addEventListener('ended', onEnded)
    // A camera that died while nobody was listening, between the setup check
    // and this effect, still counts.
    const video = media.getVideoTracks()
    if (video.length && !video.some((track) => track.readyState === 'live')) setCameraLost(true)
    return () => {
      for (const track of tracks) track.removeEventListener('ended', onEnded)
    }
  }, [active, media, mediaRevision, raise])

  // The screen goes to the host as a low-rate stream of frames, so opening
  // another app or another browser is on the interviewer's screen even though
  // it never touches this tab. Drawn from an offscreen video into a canvas.
  useEffect(() => {
    if (!active || !sharing) return
    const stream = screenStream.current
    if (!stream) return
    const video = document.createElement('video')
    video.srcObject = stream
    video.muted = true
    void video.play().catch(() => {})
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    const grab = () => {
      if (!context || !video.videoWidth) return
      const scale = Math.min(1, FRAME_WIDTH / video.videoWidth)
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      try {
        emit({ type: 'frame', from: userId, data: canvas.toDataURL('image/jpeg', 0.4) })
      } catch {
        // A tainted canvas cannot be read; nothing to send.
      }
    }
    const timer = window.setInterval(grab, FRAME_MS)
    const warm = window.setTimeout(grab, 600)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(warm)
      video.srcObject = null
    }
  }, [active, sharing, emit, userId])

  // Out of the room: hand the screen, the camera, the mic and the fullscreen
  // back. The proctor owns the camera stream, not the call, so it is the one
  // that turns the light off.
  useEffect(() => {
    if (!active) return
    return () => {
      leaveFullscreen()
      screenStream.current?.getTracks().forEach((track) => track.stop())
      screenStream.current = null
      mediaRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [active])

  // A screen shared on the setup check and then abandoned, by leaving the
  // page before walking in, is not left running either.
  useEffect(
    () => () => {
      screenStream.current?.getTracks().forEach((track) => track.stop())
    },
    [],
  )

  const shareScreen = useCallback(
    async (quiet = false) => {
      const result = await captureScreen()
      if (!result.ok) {
        if (!quiet) raise(result.reason === 'partial' ? 'screen_partial' : 'screen_declined')
        setSharing(false)
        return false
      }
      screenStream.current?.getTracks().forEach((track) => track.stop())
      screenStream.current = result.stream
      // The candidate clicking the browser's own "Stop sharing" ends the track.
      result.stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (screenStream.current !== result.stream) return
        screenStream.current = null
        setSharing(false)
        raise('screen_stopped')
      })
      setSharing(true)
      return true
    },
    [raise],
  )

  const enter = async (granted: MediaStream, report: SetupReport) => {
    // Already fullscreen from the setup check, so this mostly adds the
    // keyboard lock. Where fullscreen cannot be had, it is not required.
    if (report.fullscreen === 'on') await enterFullscreen()
    setFullscreenRequired(report.fullscreen === 'on')
    setScreenRequired(report.screen === 'on')
    setMedia(granted)
    setCameraLost(false)
    setStarted(true)
    recordEvent(roomId, userId, SETUP_EVENT, { ...report })
    emit({ type: 'ready', from: userId, name: live.current.name, report })
  }

  /**
   * Put a camera back on the same stream the call is sending, so the call
   * picks it up without being rebuilt. The same device if it is still there,
   * any camera if it is not.
   */
  const restoreCamera = async () => {
    const stream = mediaRef.current
    if (!stream) return
    setCameraError(null)
    const deviceId = stream.getVideoTracks()[0]?.getSettings().deviceId
    let fresh: MediaStream
    try {
      fresh = await whileAsking(() =>
        navigator.mediaDevices
          .getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : true })
          .catch(() => navigator.mediaDevices.getUserMedia({ video: true })),
      )
    } catch (error) {
      const name = (error as { name?: string }).name
      setCameraError(
        name === 'NotAllowedError'
          ? 'The camera is blocked. Allow it from the icon in the address bar, then try again.'
          : name === 'NotReadableError'
            ? 'Another app is using the camera. Close it, then try again.'
            : 'No camera came back. Check it is plugged in, then try again.',
      )
      return
    }
    const [track] = fresh.getVideoTracks()
    if (!track) return
    for (const dead of stream.getVideoTracks()) {
      dead.stop()
      stream.removeTrack(dead)
    }
    stream.addTrack(track)
    setMediaRevision((value) => value + 1)
    setCameraLost(false)
  }

  const resume = async () => {
    if (fullscreenRequired) await enterFullscreen()
    setWarning(null)
  }

  return {
    phase: !enabled ? 'off' : started ? 'active' : 'intro',
    needsFullscreen: active && fullscreenRequired && !fullscreen,
    needsScreen: active && screenRequired && !sharing,
    needsCamera: active && cameraLost,
    cameraError: active ? cameraError : null,
    warning: active ? warning : null,
    flags,
    sharing,
    media: active ? media : null,
    mediaRevision,
    enter,
    resume,
    shareScreen,
    restoreCamera,
  }
}

// ---- the interviewer's side -------------------------------------------------

export interface Watched {
  flags: number
  /** The flags by kind, for the seat's tooltip. */
  kinds: Partial<Record<FlagKind, number>>
  /** Set while the candidate is somewhere else right now. */
  away: 'tab' | 'window' | null
  /** Whether the candidate is sharing their screen. Null before the first beat. */
  screen: boolean | null
  /** Whether their camera is live. Null before they are in, or on an older build. */
  camera: boolean | null
  /** Still on the setup check. */
  setup: boolean
  /**
   * Whether the candidate's tab is still reporting in. False means the
   * heartbeat went silent, which is a tab closed or the monitoring torn out.
   * Null before the candidate has ever reported.
   */
  alive: boolean | null
}

interface WatchOptions {
  enabled: boolean
  roomId: string
  channel: RealtimeChannel | null
  onFlag: (from: string, name: string, line: string) => void
  /** The candidate passed the setup check and walked in. */
  onReady?: (from: string, name: string, report: SetupReport) => void
}

interface RawSeat {
  flags: number
  kinds: Partial<Record<FlagKind, number>>
  away: 'tab' | 'window' | null
  screen: boolean | null
  camera: boolean | null
  setup: boolean
  lastBeat: number
  everBeat: boolean
}

const KIND_NOUN: Partial<Record<FlagKind, [string, string]>> = {
  left_tab: ['tab switch', 'tab switches'],
  lost_focus: ['window switch', 'window switches'],
  fullscreen_exit: ['fullscreen exit', 'fullscreen exits'],
  camera_stopped: ['camera stop', 'camera stops'],
  mic_stopped: ['mic stop', 'mic stops'],
  paste_blocked: ['blocked paste', 'blocked pastes'],
  copy_blocked: ['blocked copy', 'blocked copies'],
  screen_stopped: ['screen share stop', 'screen share stops'],
}

/** "2 tab switches, 1 fullscreen exit", for a tooltip. Most frequent first. */
export function summariseKinds(kinds: Partial<Record<FlagKind, number>>): string {
  return (Object.entries(kinds) as [FlagKind, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([kind, count]) => {
      const noun = KIND_NOUN[kind]
      return `${count} ${noun ? noun[count === 1 ? 0 : 1] : kind.replace(/_/g, ' ')}`
    })
    .join(', ')
}

/** A heartbeat older than this means the tab has gone dark. */
const STALE_MS = 6500

// supabase-js has no way to take a broadcast handler off a channel, so each
// channel is bound once and the handler it calls is swapped instead. Binding
// again on every effect run would count every flag twice under StrictMode.
const watched = new WeakSet<RealtimeChannel>()

export interface WatchResult {
  seats: Record<string, Watched>
  /** The latest screen frame per candidate, as a data URL. */
  frames: Record<string, string>
}

export function useProctorWatch({
  enabled,
  roomId,
  channel,
  onFlag,
  onReady,
}: WatchOptions): WatchResult {
  const [raw, setRaw] = useState<Record<string, RawSeat>>({})
  const [frames, setFrames] = useState<Record<string, string>>({})
  // Ticks so `alive` is recomputed as heartbeats age, without a signal to
  // hang it on: silence is exactly the absence of one.
  const [, setNow] = useState(0)

  const blank = (): RawSeat => ({
    flags: 0,
    kinds: {},
    away: null,
    screen: null,
    camera: null,
    setup: false,
    lastBeat: 0,
    everBeat: false,
  })

  const handle = useRef<(signal: Signal) => void>(() => {})
  handle.current = (signal: Signal) => {
    if (!enabled) return
    if (signal.type === 'frame') {
      setFrames((prior) => ({ ...prior, [signal.from]: signal.data }))
      return
    }
    const now = Date.now()
    setRaw((prior) => {
      const held = prior[signal.from] ?? blank()
      let next: RawSeat
      if (signal.type === 'flag') {
        next = {
          ...held,
          flags: held.flags + 1,
          kinds: { ...held.kinds, [signal.kind]: (held.kinds[signal.kind] ?? 0) + 1 },
          camera: signal.kind === 'camera_stopped' ? false : held.camera,
          lastBeat: now,
          everBeat: true,
        }
      } else if (signal.type === 'ready') {
        next = { ...held, setup: false, camera: true, lastBeat: now, everBeat: true }
      } else if (signal.type === 'away') {
        next = { ...held, away: signal.reason, lastBeat: now, everBeat: true }
      } else if (signal.type === 'back') {
        next = { ...held, away: null, lastBeat: now, everBeat: true }
      } else {
        // A heartbeat, which also carries the flag count so a host who joined
        // late still sees the right total.
        next = {
          ...held,
          flags: Math.max(held.flags, signal.flags),
          screen: signal.screen,
          camera: typeof signal.camera === 'boolean' ? signal.camera : held.camera,
          setup: Boolean(signal.setup),
          lastBeat: now,
          everBeat: true,
        }
      }
      return { ...prior, [signal.from]: next }
    })
    if (signal.type === 'flag') {
      onFlag(signal.from, signal.name, describeFlag(signal.kind, signal.detail))
    } else if (signal.type === 'ready') {
      onReady?.(signal.from, signal.name, signal.report)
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

  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setNow((value) => value + 1), 2000)
    return () => window.clearInterval(timer)
  }, [enabled])

  // A refreshed interviewer tab starts from what is already on the record,
  // not from zero. The timeline is readable by the owner and nobody else.
  useEffect(() => {
    if (!enabled || !roomId) return
    let live = true
    void readTimeline(roomId).then(
      (entries) => {
        if (!live) return
        const counts: Record<string, number> = {}
        const kinds: Record<string, Partial<Record<FlagKind, number>>> = {}
        for (const entry of entries) {
          if (entry.actor && FLAG_KINDS.has(entry.kind)) {
            counts[entry.actor] = (counts[entry.actor] ?? 0) + 1
            const mine = (kinds[entry.actor] ??= {})
            const kind = entry.kind as FlagKind
            mine[kind] = (mine[kind] ?? 0) + 1
          }
        }
        setRaw((prior) => {
          const next = { ...prior }
          for (const [actor, count] of Object.entries(counts)) {
            const held = next[actor] ?? blank()
            // Live signals may already have landed, so the larger count wins
            // kind by kind, the same way the total does.
            const merged = { ...held.kinds }
            for (const [kind, value] of Object.entries(kinds[actor] ?? {}) as [FlagKind, number][]) {
              merged[kind] = Math.max(merged[kind] ?? 0, value)
            }
            next[actor] = { ...held, flags: Math.max(held.flags, count), kinds: merged }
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

  if (!enabled) return { seats: {}, frames: {} }

  const now = Date.now()
  const seats: Record<string, Watched> = {}
  for (const [id, seat] of Object.entries(raw)) {
    seats[id] = {
      flags: seat.flags,
      kinds: seat.kinds,
      away: seat.away,
      screen: seat.screen,
      camera: seat.camera,
      setup: seat.setup,
      alive: seat.everBeat ? now - seat.lastBeat < STALE_MS : null,
    }
  }
  return { seats, frames }
}
