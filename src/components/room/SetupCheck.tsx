import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Owl } from '../Owl'
import type { OwlMood } from '../Owl'
import {
  CALL_AUDIO,
  canAskForMedia,
  deviceProblem,
  fullscreenSupported,
  screenShareSupported,
} from '../../lib/room/media'
import type { DeviceProblem } from '../../lib/room/media'
import { enterFullscreen } from '../../lib/room/proctor'
import type { SetupReport } from '../../lib/room/proctor'

/**
 * The candidate's setup check, before the room opens. The same idea as the
 * system checks on CodeSignal or HackerRank: one screen at a time, each one a
 * thing the interview needs, and the door only opens once they all pass.
 *
 * Order matters. The rules come first so nothing after them is a surprise.
 * Camera and mic come before the screen share because the browser's screen
 * picker is the most confusing prompt of the lot, and fullscreen comes last
 * because every prompt before it can knock the page out of fullscreen.
 *
 * Nothing here is proctored yet. Saying no to a prompt is how a candidate
 * finds out what the browser is asking, so it is explained, not flagged. The
 * proctoring starts on "Enter interview", with the stream granted here.
 */

type StepId = 'rules' | 'camera' | 'mic' | 'screen' | 'fullscreen'

type DeviceStatus = 'idle' | 'asking' | 'ok' | DeviceProblem | 'unavailable'

interface Device {
  status: DeviceStatus
  stream: MediaStream | null
  deviceId: string
  devices: MediaDeviceInfo[]
}

const IDLE: Device = { status: 'idle', stream: null, deviceId: '', devices: [] }

const OWL: Record<StepId | 'ready', OwlMood> = {
  rules: 'checklist',
  camera: 'wink',
  mic: 'music',
  screen: 'search',
  fullscreen: 'warrior',
  ready: 'thumbsup',
}

/** Above this the meter says it can hear you. The same floor the call uses for speaking. */
const HEARD_RMS = 0.035

function stop(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

/** Where the browser keeps the switch that was just flipped to Block. */
function allowHelp(what: 'camera' | 'microphone'): string {
  const agent = typeof navigator === 'undefined' ? '' : navigator.userAgent
  if (/iPhone|iPad|iPod/.test(agent)) {
    return `Open the Settings app, go to Safari, then ${what === 'camera' ? 'Camera' : 'Microphone'}, and choose Allow. Then come back and try again.`
  }
  if (/Firefox\//.test(agent)) {
    return `Click the crossed out ${what} icon in the address bar, remove the block, then try again.`
  }
  if (/Safari\//.test(agent) && !/Chrome\/|Chromium\/|Edg\//.test(agent)) {
    return `In the menu bar choose Safari, then Settings for This Website, and set ${what === 'camera' ? 'Camera' : 'Microphone'} to Allow. Then try again.`
  }
  return `Click the icon at the left end of the address bar, set ${what === 'camera' ? 'Camera' : 'Microphone'} to Allow, then try again. You may need to reload the page.`
}

function problemText(status: DeviceStatus, what: 'camera' | 'microphone'): string {
  switch (status) {
    case 'denied':
      return `Your browser blocked the ${what}. ${allowHelp(what)}`
    case 'missing':
      return `No ${what} was found. Plug one in, then try again.`
    case 'busy':
      return `Another app is using the ${what}. Close it (a video call, say), then try again.`
    case 'unavailable':
      return `This page cannot reach a ${what}. Open the room over https, in a current browser.`
    default:
      return `The ${what} did not start. Try again, or pick another one.`
  }
}

export function SetupCheck({
  name,
  title,
  sharing,
  onShareScreen,
  onEnter,
}: {
  name: string
  title: string
  /** Whether the whole screen is being shared, owned by the proctor. */
  sharing: boolean
  onShareScreen: () => Promise<boolean>
  onEnter: (stream: MediaStream, report: SetupReport) => Promise<void>
}) {
  const [agreed, setAgreed] = useState(false)
  const [camera, setCamera] = useState<Device>(IDLE)
  const [mic, setMic] = useState<Device>(IDLE)
  const [heard, setHeard] = useState(false)
  const [screenNote, setScreenNote] = useState('')
  const [screenBusy, setScreenBusy] = useState(false)
  const [fullscreen, setFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )
  const [fullscreenNote, setFullscreenNote] = useState('')
  const [entering, setEntering] = useState(false)

  // Read once. Neither changes while the page is open.
  const [canFullscreen] = useState(fullscreenSupported)
  const [canShare] = useState(screenShareSupported)

  const steps: { id: StepId; label: string; done: boolean; skipped?: boolean }[] = [
    { id: 'rules', label: 'Rules', done: agreed },
    { id: 'camera', label: 'Camera', done: camera.status === 'ok' },
    { id: 'mic', label: 'Microphone', done: mic.status === 'ok' },
    { id: 'screen', label: 'Screen', done: !canShare || sharing, skipped: !canShare },
    { id: 'fullscreen', label: 'Full screen', done: !canFullscreen || fullscreen, skipped: !canFullscreen },
  ]
  const [index, setIndex] = useState(0)
  const step = steps[index]
  const ready = steps.every((entry) => entry.done)
  const last = index === steps.length - 1

  // Streams are held in refs as well as state, so the unmount below stops
  // exactly what is live, and a handed over stream is left alone.
  const cameraRef = useRef<MediaStream | null>(null)
  const micRef = useRef<MediaStream | null>(null)
  const handed = useRef(false)
  const alive = useRef(true)
  const asking = useRef({ camera: false, mic: false })

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (!handed.current) {
        stop(cameraRef.current)
        stop(micRef.current)
        cameraRef.current = null
        micRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const read = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', read)
    return () => document.removeEventListener('fullscreenchange', read)
  }, [])

  const ask = useCallback(async (kind: 'camera' | 'mic', deviceId?: string) => {
    const set = kind === 'camera' ? setCamera : setMic
    const held = kind === 'camera' ? cameraRef : micRef
    if (!canAskForMedia()) {
      set((prior) => ({ ...prior, status: 'unavailable' }))
      return
    }
    if (asking.current[kind]) return
    asking.current[kind] = true
    set((prior) => ({ ...prior, status: 'asking' }))
    try {
      const constraints: MediaStreamConstraints =
        kind === 'camera'
          ? { video: deviceId ? { deviceId: { exact: deviceId } } : true }
          : { audio: deviceId ? { ...CALL_AUDIO, deviceId: { exact: deviceId } } : CALL_AUDIO }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      if (!alive.current) {
        stop(stream)
        return
      }
      // A switch of device: the old one goes dark before the new one shows.
      if (held.current !== stream) stop(held.current)
      held.current = stream
      const [track] = kind === 'camera' ? stream.getVideoTracks() : stream.getAudioTracks()
      // Pulled out from under the check (unplugged, or taken by another app).
      track?.addEventListener('ended', () => {
        if (held.current !== stream) return
        set((prior) => ({ ...prior, status: 'failed', stream: null }))
      })
      // Labels only come back once a permission is granted, which is why the
      // list is read here and not up front.
      const all = await navigator.mediaDevices.enumerateDevices().catch(() => [])
      set({
        status: 'ok',
        stream,
        deviceId: track?.getSettings().deviceId ?? '',
        devices: all.filter((device) => device.kind === (kind === 'camera' ? 'videoinput' : 'audioinput')),
      })
    } catch (error) {
      if (alive.current) set((prior) => ({ ...prior, status: deviceProblem(error), stream: null }))
    } finally {
      asking.current[kind] = false
    }
  }, [])

  // Each device is asked for when its step opens, the way the hosted test
  // sites do it: the prompt appears next to the words explaining it.
  useEffect(() => {
    if (step.id === 'camera' && camera.status === 'idle') void ask('camera')
    if (step.id === 'mic' && mic.status === 'idle') void ask('mic')
    // Only on arriving at a step, not on every status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id])

  // A camera plugged in or out shows up in the picker without a reload.
  useEffect(() => {
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    if (!media?.addEventListener) return
    const refresh = () => {
      void media.enumerateDevices().then((all) => {
        setCamera((prior) =>
          prior.status === 'ok' ? { ...prior, devices: all.filter((d) => d.kind === 'videoinput') } : prior,
        )
        setMic((prior) =>
          prior.status === 'ok' ? { ...prior, devices: all.filter((d) => d.kind === 'audioinput') } : prior,
        )
      })
    }
    media.addEventListener('devicechange', refresh)
    return () => media.removeEventListener('devicechange', refresh)
  }, [])

  const shareScreen = async () => {
    setScreenNote('')
    setScreenBusy(true)
    try {
      const ok = await onShareScreen()
      if (!ok) {
        setScreenNote(
          'That was not the entire screen. In the picker, choose the Entire screen tab, pick your screen, then Share.',
        )
      }
    } finally {
      setScreenBusy(false)
    }
  }

  const goFullscreen = async () => {
    setFullscreenNote('')
    const ok = await enterFullscreen()
    if (!ok) setFullscreenNote('The browser said no. Click the button again, and allow full screen if it asks.')
  }

  const enter = async () => {
    const video = cameraRef.current?.getVideoTracks().filter((track) => track.readyState === 'live') ?? []
    const audio = micRef.current?.getAudioTracks().filter((track) => track.readyState === 'live') ?? []
    if (!ready || !video.length || !audio.length) return
    setEntering(true)
    const stream = new MediaStream([...video, ...audio])
    handed.current = true
    try {
      await onEnter(stream, {
        camera: video[0].label || 'Camera',
        mic: audio[0].label || 'Microphone',
        fullscreen: canFullscreen ? 'on' : 'unsupported',
        screen: canShare ? 'on' : 'unsupported',
      })
    } catch {
      handed.current = false
      setEntering(false)
    }
  }

  const next = () => setIndex((value) => Math.min(value + 1, steps.length - 1))
  const back = () => setIndex((value) => Math.max(value - 1, 0))
  // A later step can be opened once every step before it has passed.
  const reachable = (at: number) => steps.slice(0, at).every((entry) => entry.done)

  return (
    <div className="setup-veil" role="dialog" aria-modal="true" aria-labelledby="setup-title">
      <div className="setup-card animate-pop-in">
        {/* The rail: where you are, and what is still to do. */}
        <aside className="setup-rail">
          <div className="flex items-center gap-3">
            <Owl mood={ready ? OWL.ready : OWL[step.id]} size={56} motion="none" eager />
            <div className="min-w-0">
              <p className="setup-eyebrow">Setup check</p>
              <h2 id="setup-title" className="truncate font-display text-[17px] font-bold text-night-ink">
                {title || 'Interview'}
              </h2>
              <p className="truncate text-[12px] text-night-muted">Joining as {name}</p>
            </div>
          </div>
          <ol className="setup-steps" aria-label="Setup steps">
            {steps.map((entry, at) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => setIndex(at)}
                  disabled={!reachable(at)}
                  aria-current={at === index ? 'step' : undefined}
                  className="setup-step"
                  data-state={entry.done ? (entry.skipped ? 'skipped' : 'done') : at === index ? 'current' : 'todo'}
                >
                  <span className="setup-step-mark" aria-hidden>
                    {entry.done && !entry.skipped ? <TickIcon /> : at + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                  {entry.skipped && <span className="setup-step-note">Skipped</span>}
                </button>
              </li>
            ))}
          </ol>
        </aside>

        <section className="setup-body">
          <div key={step.id} className="animate-fade-up min-h-0 flex-1">
            {step.id === 'rules' && (
              <Panel heading="This interview is proctored" lead="Here is what that means, before anything is switched on.">
                <ul className="mt-4 space-y-2.5">
                  <Rule>Your camera and microphone stay on for the whole interview.</Rule>
                  <Rule>The room stays in full screen, and you share your entire screen.</Rule>
                  <Rule>
                    Your interviewer sees, as it happens, when you leave full screen, switch tabs or windows, or
                    your camera stops. Each one is counted and kept on the record.
                  </Rule>
                  <Rule>Pasting from outside the room, opening links and leaving the page are blocked.</Rule>
                </ul>
                <label className="setup-agree mt-5">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="h-4 w-4 accent-(--color-brand)"
                  />
                  I understand and agree to these rules.
                </label>
              </Panel>
            )}

            {step.id === 'camera' && (
              <Panel heading="Camera" lead="Required. Your interviewer sees you for the whole session.">
                <Preview stream={camera.stream} status={camera.status} />
                <DeviceRow
                  label="Camera"
                  device={camera}
                  onPick={(id) => void ask('camera', id)}
                />
                <Problem status={camera.status} what="camera" onRetry={() => void ask('camera', camera.deviceId || undefined)} />
              </Panel>
            )}

            {step.id === 'mic' && (
              <Panel
                heading="Microphone"
                lead="Required. The call runs on audio first, so without a mic you cannot be heard. Say something to test it."
              >
                <Meter stream={mic.stream} onHeard={() => setHeard(true)} />
                <p className="mt-2 text-[12px] text-muted" aria-live="polite">
                  {mic.status === 'ok' ? (heard ? 'We can hear you.' : 'Listening. Say a few words.') : ' '}
                </p>
                <DeviceRow label="Microphone" device={mic} onPick={(id) => void ask('mic', id)} />
                <Problem status={mic.status} what="microphone" onRetry={() => void ask('mic', mic.deviceId || undefined)} />
              </Panel>
            )}

            {step.id === 'screen' && (
              <Panel
                heading="Share your entire screen"
                lead={
                  canShare
                    ? 'Required. Your interviewer sees a small, low rate picture of your screen.'
                    : 'Skipped. This browser cannot share a screen (most phones and tablets cannot). Your interviewer will see that.'
                }
              >
                {canShare && (
                  <>
                    <Status ok={sharing} okText="Sharing your entire screen." waitText="Not sharing yet." />
                    {!sharing && (
                      <button
                        type="button"
                        onClick={() => void shareScreen()}
                        disabled={screenBusy}
                        className="setup-action mt-4"
                      >
                        <MonitorIcon />
                        {screenBusy ? 'Waiting for the picker' : 'Share entire screen'}
                      </button>
                    )}
                    {screenNote && <p className="setup-problem mt-3">{screenNote}</p>}
                  </>
                )}
              </Panel>
            )}

            {step.id === 'fullscreen' && (
              <Panel
                heading="Full screen"
                lead={
                  canFullscreen
                    ? 'Required. Leaving full screen covers the room until you come back, and your interviewer is told.'
                    : 'Skipped. This browser does not support full screen for a page (iPhone Safari is the usual one). Your interviewer will see that, and the rest of the proctoring still runs.'
                }
              >
                {canFullscreen && (
                  <>
                    <Status ok={fullscreen} okText="Full screen is on." waitText="Not in full screen yet." />
                    {!fullscreen && (
                      <button type="button" onClick={() => void goFullscreen()} className="setup-action mt-4">
                        <ExpandIcon />
                        Enter full screen
                      </button>
                    )}
                    {fullscreenNote && <p className="setup-problem mt-3">{fullscreenNote}</p>}
                  </>
                )}
              </Panel>
            )}
          </div>

          <footer className="setup-foot">
            <button type="button" onClick={back} disabled={index === 0} className="setup-back">
              Back
            </button>
            <span className="min-w-0 flex-1 truncate text-center text-[12px] text-muted">
              {ready ? 'All set' : `Step ${index + 1} of ${steps.length}`}
            </span>
            {last ? (
              <button
                type="button"
                onClick={() => void enter()}
                disabled={!ready || entering}
                className="setup-enter"
                title={ready ? undefined : 'Finish every step first'}
              >
                {entering ? 'Entering' : 'Enter interview'}
              </button>
            ) : (
              <button type="button" onClick={next} disabled={!step.done} className="setup-enter">
                Next
              </button>
            )}
          </footer>
        </section>
      </div>
    </div>
  )
}

function Panel({ heading, lead, children }: { heading: string; lead: string; children?: ReactNode }) {
  return (
    <div>
      <h3 className="text-[18px] font-bold text-ink">{heading}</h3>
      <p className="mt-1 max-w-[56ch] text-[13px] leading-5 text-ink-soft">{lead}</p>
      {children}
    </div>
  )
}

function Rule({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5 text-[13px] leading-5 text-ink-soft">
      <span className="mt-[3px] text-brand" aria-hidden>
        <ShieldIcon />
      </span>
      <span>{children}</span>
    </li>
  )
}

function Status({ ok, okText, waitText }: { ok: boolean; okText: string; waitText: string }) {
  return (
    <p className="setup-status mt-4" data-ok={ok} aria-live="polite">
      <span className="setup-status-dot" aria-hidden />
      {ok ? okText : waitText}
    </p>
  )
}

function Problem({
  status,
  what,
  onRetry,
}: {
  status: DeviceStatus
  what: 'camera' | 'microphone'
  onRetry: () => void
}) {
  if (status === 'idle' || status === 'asking' || status === 'ok') return null
  return (
    <div className="setup-problem mt-3" role="alert">
      <p>{problemText(status, what)}</p>
      {status !== 'unavailable' && (
        <button type="button" onClick={onRetry} className="setup-retry mt-2">
          Try again
        </button>
      )}
    </div>
  )
}

/** A device picker, shown once there is a choice to make. */
function DeviceRow({ label, device, onPick }: { label: string; device: Device; onPick: (id: string) => void }) {
  if (device.status !== 'ok' || device.devices.length < 2) return null
  return (
    <label className="mt-3 flex items-center gap-2 text-[12px] font-semibold text-ink-soft">
      {label}
      <select
        value={device.deviceId}
        onChange={(event) => onPick(event.target.value)}
        className="setup-select min-w-0 flex-1"
      >
        {device.devices.map((entry, at) => (
          <option key={entry.deviceId || at} value={entry.deviceId}>
            {entry.label || `${label} ${at + 1}`}
          </option>
        ))}
      </select>
    </label>
  )
}

function Preview({ stream, status }: { stream: MediaStream | null; status: DeviceStatus }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.srcObject = stream
    if (stream) void element.play().catch(() => {})
  }, [stream])
  return (
    <div className="setup-preview mt-4">
      {/* Mirrored, the way every video call shows you to yourself. */}
      <video ref={ref} autoPlay playsInline muted className={`h-full w-full -scale-x-100 object-cover ${stream ? '' : 'opacity-0'}`} />
      {!stream && (
        <span className="absolute inset-0 grid place-items-center text-[12px] font-medium text-night-muted">
          {status === 'asking' ? 'Waiting for your browser to ask' : 'No picture yet'}
        </span>
      )}
    </div>
  )
}

/**
 * A live level for the mic. Drawn straight onto the bar's style from an
 * animation frame rather than through state, so a talking candidate does not
 * re-render the whole check sixty times a second.
 */
function Meter({ stream, onHeard }: { stream: MediaStream | null; onHeard: () => void }) {
  const bar = useRef<HTMLSpanElement>(null)
  const heard = useRef(onHeard)
  heard.current = onHeard

  useEffect(() => {
    if (!stream || typeof AudioContext === 'undefined') return
    const context = new AudioContext()
    void context.resume().catch(() => {})
    let source: MediaStreamAudioSourceNode
    try {
      source = context.createMediaStreamSource(stream)
    } catch {
      void context.close()
      return
    }
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    const samples = new Uint8Array(analyser.fftSize)
    let frame = 0
    const draw = () => {
      analyser.getByteTimeDomainData(samples)
      let sum = 0
      for (const sample of samples) {
        const centred = (sample - 128) / 128
        sum += centred * centred
      }
      const rms = Math.sqrt(sum / samples.length)
      if (rms > HEARD_RMS) heard.current()
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, rms * 6)})`
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      source.disconnect()
      void context.close().catch(() => {})
    }
  }, [stream])

  return (
    <div className="setup-meter mt-4" role="img" aria-label="Microphone level">
      <span ref={bar} className="setup-meter-fill" />
    </div>
  )
}

function TickIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 8.5 6.4 11.4 12.5 4.8" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.6-5 7-2.9-1.4-5-3.9-5-7V3.4z" />
      <path d="m5.7 8 1.6 1.6L10.5 6.4" />
    </svg>
  )
}

function MonitorIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="9" rx="1.2" />
      <path d="M5.5 14h5M8 11.5V14" />
    </svg>
  )
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
    </svg>
  )
}
