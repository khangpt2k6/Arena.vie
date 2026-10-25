import { useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Peer } from '../../lib/room/useRoomSession'
import { summariseKinds, whileAsking } from '../../lib/room/proctor'
import type { Watched } from '../../lib/room/proctor'
import { CALL_AUDIO } from '../../lib/room/media'
import { ProfileAvatar } from '../ProfileAvatar'
import { Owl } from '../Owl'

/**
 * Four-way audio and video as a WebRTC mesh, signalled over the room's
 * broadcast channel.
 *
 * A mesh means every pair holds its own connection: four people is six
 * connections and three uploads each, which a laptop handles. It stops scaling
 * at about five, and past that the answer is an SFU, which is a server.
 *
 * Signalling is the only thing that goes through Supabase. Once a pair has
 * exchanged an offer, an answer and their ICE candidates, the audio and video
 * travel directly between the two browsers.
 *
 * The microphone is the part an interview cannot do without, so joining is
 * audio first and the camera is a separate switch on top of it. Somebody with
 * no camera, or one another app is holding, still gets into the call.
 *
 * A proctored candidate is the exception. Their camera and mic were granted
 * on the setup check, and that stream is handed in here and joined at once,
 * so they are never asked twice. It stays the proctor's stream: the call only
 * borrows it, cannot switch the camera off, and does not stop it on the way
 * out.
 */

const SIGNAL = 'webrtc'

/**
 * Who is in the call, muted, on camera. A track that has gone quiet looks the
 * same as a muted one from the far end, so each seat says which it is.
 */
const MEDIA = 'media-state'

/** Seats in a room, mirroring the roster in the top bar. */
const SEATS = 4

// A public STUN server is enough to discover a peer's address behind most
// home and office NATs. It is not enough behind a symmetric NAT, which needs
// a TURN relay: that has to be hosted and paid for, so this build says so
// rather than leaving a connection spinning.
const ICE: RTCConfiguration = {
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
}

type Signal =
  | { kind: 'offer'; from: string; to: string; sdp: string }
  | { kind: 'answer'; from: string; to: string; sdp: string }
  | { kind: 'ice'; from: string; to: string; candidate: RTCIceCandidateInit }

interface MediaState {
  from: string
  on: boolean
  cam: boolean
  muted: boolean
}

interface Props {
  channel: RealtimeChannel | null
  selfId: string
  peers: Peer[]
  /** The interviewer's view of each candidate. Absent for everyone else. */
  watch?: Record<string, Watched>
  /** The candidate's latest screen frame, keyed by user id. Owner only. */
  screens?: Record<string, string>
  /**
   * A stream granted on the setup check, to join the call with. `revision`
   * moves when a track on it is swapped, which the stream does not announce.
   */
  handoff?: { stream: MediaStream; revision: number } | null
  /** Proctored: the camera and the call stay on, so their switches are gone. */
  locked?: boolean
  /**
   * The call is on another app. The panel folds to its header, we leave this
   * call, and nobody else's audio plays, so nothing is heard twice.
   */
  elsewhere?: boolean
  /** Move the call to another app, or back here. Absent means no switch. */
  onElsewhere?: (next: boolean) => void
  /**
   * Join without a click on Join. `ask` joins with the camera and lets the
   * browser prompt; otherwise only devices the browser already allows are
   * used, so a refresh never opens a prompt by surprise. A new object is a
   * new request.
   */
  autoJoin?: { ask: boolean } | null
}

/** Whether the browser already allows a device, without asking. Unknown counts as no. */
async function allowed(device: 'microphone' | 'camera'): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: device as PermissionName })
    return status.state === 'granted'
  } catch {
    return false
  }
}

// ---- audio levels -------------------------------------------------------------

let sharedContext: AudioContext | null = null

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null
  sharedContext ??= new AudioContext()
  return sharedContext
}

/** A context made before any click starts suspended, and measures silence. */
function wakeAudio() {
  const context = audioContext()
  if (context && context.state === 'suspended') void context.resume().catch(() => {})
}

/** RMS over one window of samples, on a 0..1 scale. Speech sits well above it. */
const SPEAKING_RMS = 0.035
/** How long the ring stays lit after the last loud window, so it does not flicker between words. */
const SPEAKING_HOLD_MS = 350

function useSpeaking(stream: MediaStream | null, audioId: string | null): boolean {
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!stream || !audioId) return
    const context = audioContext()
    if (!context) return
    let source: MediaStreamAudioSourceNode
    try {
      source = context.createMediaStreamSource(new MediaStream(stream.getAudioTracks()))
    } catch {
      return
    }
    // Never connected to the output: the media element already plays the
    // sound, and this is only here to measure it.
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    const samples = new Uint8Array(analyser.fftSize)
    let loudAt = -Infinity
    let lit = false

    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples)
      let sum = 0
      for (const sample of samples) {
        const centred = (sample - 128) / 128
        sum += centred * centred
      }
      const now = performance.now()
      if (Math.sqrt(sum / samples.length) > SPEAKING_RMS) loudAt = now
      const next = now - loudAt < SPEAKING_HOLD_MS
      if (next !== lit) {
        lit = next
        setSpeaking(next)
      }
    }, 110)

    return () => {
      window.clearInterval(timer)
      source.disconnect()
      analyser.disconnect()
      setSpeaking(false)
    }
  }, [stream, audioId])

  return speaking
}

/**
 * The live audio and video tracks on a stream, followed as they come and go.
 *
 * A remote video track reads as muted until frames arrive and again once the
 * far end takes its camera away, so a tile shows a picture only while there
 * is one to show, rather than a black rectangle.
 *
 * A stream only fires addtrack for tracks the browser adds, never for ones
 * this page adds itself, so our own tile passes a revision that changes when
 * the camera does.
 */
function useTracks(
  stream: MediaStream | null,
  revision: unknown = null,
): { audioId: string | null; videoId: string | null } {
  const [ids, setIds] = useState<{ audioId: string | null; videoId: string | null }>({
    audioId: null,
    videoId: null,
  })

  useEffect(() => {
    if (!stream) {
      setIds({ audioId: null, videoId: null })
      return
    }
    const bound = new Set<MediaStreamTrack>()
    const read = () => {
      const audio = stream.getAudioTracks().find((track) => track.readyState === 'live')
      const video = stream
        .getVideoTracks()
        .find((track) => track.readyState === 'live' && !track.muted)
      setIds((prior) =>
        prior.audioId === (audio?.id ?? null) && prior.videoId === (video?.id ?? null)
          ? prior
          : { audioId: audio?.id ?? null, videoId: video?.id ?? null },
      )
      for (const track of stream.getTracks()) {
        if (bound.has(track)) continue
        bound.add(track)
        track.addEventListener('mute', read)
        track.addEventListener('unmute', read)
        track.addEventListener('ended', read)
      }
    }
    read()
    stream.addEventListener('addtrack', read)
    stream.addEventListener('removetrack', read)
    return () => {
      stream.removeEventListener('addtrack', read)
      stream.removeEventListener('removetrack', read)
      for (const track of bound) {
        track.removeEventListener('mute', read)
        track.removeEventListener('unmute', read)
        track.removeEventListener('ended', read)
      }
    }
  }, [stream, revision])

  return ids
}

export function RoomVideo({
  channel,
  selfId,
  peers,
  watch,
  screens,
  handoff,
  locked = false,
  elsewhere = false,
  onElsewhere,
  autoJoin = null,
}: Props) {
  const [on, setOn] = useState(false)
  const [cam, setCam] = useState(false)
  const [muted, setMuted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [streams, setStreams] = useState<Record<string, MediaStream>>({})
  const [media, setMedia] = useState<Record<string, MediaState>>({})
  // The browser refused to play sound before anyone clicked on the page. A
  // refreshed tab is the usual way to get here.
  const [soundBlocked, setSoundBlocked] = useState(false)
  const [unlock, setUnlock] = useState(0)
  // The screen frame the interviewer has clicked to enlarge.
  const [zoom, setZoom] = useState<string | null>(null)

  // One stream for the whole call, with tracks added and taken off it. Every
  // track then arrives at the far end on the same stream, so turning the
  // camera on does not replace the stream carrying the microphone.
  const localStream = useRef<MediaStream | null>(null)
  const connections = useRef(new Map<string, RTCPeerConnection>())
  // The borrowed stream, which this component must never stop.
  const borrowed = useRef<MediaStream | null>(null)
  borrowed.current = handoff?.stream ?? null

  const others = peers.filter((peer) => !peer.isSelf && peer.userId)
  const othersKey = others.map((peer) => peer.userId).join(',')

  // Read from callbacks that outlive a render, so a connection built minutes
  // ago still signals over the current channel.
  const channelRef = useRef(channel)
  channelRef.current = channel

  /**
   * Perfect negotiation state, one entry per peer.
   *
   * The first version of this gated offers on `selfId > peer.userId`, meaning
   * only the lower id ever offered. That does avoid glare, and it also means
   * that when the higher id is the one who turns their camera on, no offer is
   * ever sent and nobody sees them. Two people, one camera, no video.
   *
   * The fix is the pattern the spec calls perfect negotiation: everyone offers
   * whenever their own tracks change, and a genuine collision is resolved by
   * politeness rather than prevented by silence. The polite peer rolls its own
   * offer back and answers; the impolite peer ignores the incoming one and
   * keeps going.
   */
  interface Nego {
    makingOffer: boolean
    ignoreOffer: boolean
    settingRemoteAnswer: boolean
  }
  const nego = useRef(new Map<string, Nego>())

  const stateFor = (peerId: string): Nego => {
    let held = nego.current.get(peerId)
    if (!held) {
      held = { makingOffer: false, ignoreOffer: false, settingRemoteAnswer: false }
      nego.current.set(peerId, held)
    }
    return held
  }

  /** The higher id yields. Both ends compute the same answer from the ids. */
  const isPolite = (peerId: string) => selfId > peerId

  const signal = (message: Signal) => {
    void channelRef.current?.send({ type: 'broadcast', event: SIGNAL, payload: message })
  }

  const teardown = () => {
    connections.current.forEach((connection) => connection.close())
    connections.current.clear()
    nego.current.clear()
    if (localStream.current !== borrowed.current) {
      localStream.current?.getTracks().forEach((track) => track.stop())
    }
    localStream.current = null
    setStreams({})
  }

  useEffect(() => teardown, [])

  // A click anywhere counts as the gesture a suspended audio context waits for.
  useEffect(() => {
    window.addEventListener('pointerdown', wakeAudio)
    window.addEventListener('keydown', wakeAudio)
    return () => {
      window.removeEventListener('pointerdown', wakeAudio)
      window.removeEventListener('keydown', wakeAudio)
    }
  }, [])

  const connectionFor = (peerId: string): RTCPeerConnection => {
    const held = connections.current.get(peerId)
    if (held) return held

    const connection = new RTCPeerConnection(ICE)
    connections.current.set(peerId, connection)
    const state = stateFor(peerId)

    localStream.current?.getTracks().forEach((track) => {
      connection.addTrack(track, localStream.current as MediaStream)
    })

    // The browser tells us when an offer is needed: on the first track, and
    // again every time tracks change. Doing it here rather than in join()
    // is what makes turning a camera on later, or off and on again, work.
    connection.onnegotiationneeded = () => {
      void (async () => {
        try {
          state.makingOffer = true
          await connection.setLocalDescription()
          if (connection.localDescription) {
            signal({
              kind: 'offer',
              from: selfId,
              to: peerId,
              sdp: connection.localDescription.sdp,
            })
          }
        } catch {
          // A failed offer is recoverable: the next change fires again.
        } finally {
          state.makingOffer = false
        }
      })()
    }

    connection.onicecandidate = (event) => {
      if (!event.candidate) return
      signal({
        kind: 'ice',
        from: selfId,
        to: peerId,
        candidate: event.candidate.toJSON(),
      })
    }

    connection.ontrack = (event) => {
      const [stream] = event.streams
      if (stream) {
        setStreams((prior) => (prior[peerId] === stream ? prior : { ...prior, [peerId]: stream }))
      }
    }

    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') {
        setNotice('Peer connection failed. Your network may be blocking it.')
        // Asking the browser to gather again recovers the common case where a
        // candidate arrived late rather than never.
        try {
          connection.restartIce()
        } catch {
          // Older engines do not have it; the notice already said what to do.
        }
      }
    }

    return connection
  }

  // Signalling. Mounted whether or not we are in the call, because a peer who
  // starts first must still reach us, and we should hear them either way.
  useEffect(() => {
    if (!channel) return
    channel.on('broadcast', { event: SIGNAL }, ({ payload }) => {
      const message = payload as Signal
      if (!message || message.to !== selfId) return

      void (async () => {
        const connection = connectionFor(message.from)
        const state = stateFor(message.from)
        const polite = isPolite(message.from)

        try {
          if (message.kind === 'offer') {
            // A collision is an offer arriving while we have one in flight or
            // while our own local description is not yet stable.
            const ready =
              !state.makingOffer &&
              (connection.signalingState === 'stable' || state.settingRemoteAnswer)
            state.ignoreOffer = !polite && !ready
            if (state.ignoreOffer) return

            // setRemoteDescription with an offer performs the rollback for the
            // polite peer implicitly, which is the whole reason this pattern is
            // shorter than doing it by hand.
            await connection.setRemoteDescription({ type: 'offer', sdp: message.sdp })
            await connection.setLocalDescription()
            if (connection.localDescription) {
              signal({
                kind: 'answer',
                from: selfId,
                to: message.from,
                sdp: connection.localDescription.sdp,
              })
            }
          } else if (message.kind === 'answer') {
            state.settingRemoteAnswer = true
            await connection.setRemoteDescription({ type: 'answer', sdp: message.sdp })
            state.settingRemoteAnswer = false
          } else {
            try {
              await connection.addIceCandidate(message.candidate)
            } catch (error) {
              // A candidate for an offer we deliberately ignored is expected.
              if (!state.ignoreOffer) throw error
            }
          }
        } catch {
          state.settingRemoteAnswer = false
        }
      })()
    })
    channel.on('broadcast', { event: MEDIA }, ({ payload }) => {
      const state = payload as MediaState
      if (!state || typeof state.from !== 'string' || state.from === selfId) return
      setMedia((prior) => ({ ...prior, [state.from]: state }))
    })
  }, [channel, selfId])

  // Say where we stand whenever it changes, and again whenever somebody new
  // arrives, since they missed every earlier announcement.
  useEffect(() => {
    if (!channel) return
    const state: MediaState = { from: selfId, on, cam, muted }
    void channel.send({ type: 'broadcast', event: MEDIA, payload: state })
  }, [channel, selfId, on, cam, muted, othersKey])

  // Somebody joined after we started. They have no connection to us yet, and
  // creating one fires onnegotiationneeded, which sends them the offer.
  useEffect(() => {
    if (on) {
      for (const peer of others) {
        if (!connections.current.has(peer.userId)) connectionFor(peer.userId)
      }
    }
    // Somebody left: drop the connection so a rejoin starts clean.
    const present = new Set(others.map((peer) => peer.userId))
    for (const [peerId, connection] of connections.current) {
      if (present.has(peerId)) continue
      connection.close()
      connections.current.delete(peerId)
      nego.current.delete(peerId)
      setStreams((prior) => {
        if (!(peerId in prior)) return prior
        const next = { ...prior }
        delete next[peerId]
        return next
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, othersKey])

  const deviceError = (error: unknown, what: 'microphone' | 'camera'): string => {
    const name = (error as { name?: string }).name
    // A page cannot lift a block itself: only the person can, from the site
    // settings, so say where they are.
    if (name === 'NotAllowedError') {
      return `The ${what} is blocked. Allow it from the icon in the address bar, then retry.`
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return `No ${what} found.`
    if (name === 'NotReadableError') return `Another app is using the ${what}.`
    return `Couldn't start the ${what}.`
  }

  /** Put one of our tracks on every connection, existing or not. */
  const publish = (track: MediaStreamTrack, stream: MediaStream) => {
    for (const peer of others) {
      const connection = connectionFor(peer.userId)
      if (connection.getSenders().some((sender) => sender.track === track)) continue
      // Each addTrack fires onnegotiationneeded, so the offers go out on
      // their own.
      connection.addTrack(track, stream)
    }
  }

  const unpublish = (track: MediaStreamTrack) => {
    for (const connection of connections.current.values()) {
      const sender = connection.getSenders().find((held) => held.track === track)
      if (sender) connection.removeTrack(sender)
    }
  }

  /**
   * Join with the microphone, and the camera too if asked.
   *
   * A camera that is missing or busy falls back to audio, because being heard
   * matters more than being seen. A missing microphone is the one failure
   * that keeps somebody out.
   */
  const join = async (withCamera: boolean) => {
    setNotice('')
    setBusy(true)
    wakeAudio()
    try {
      let stream: MediaStream
      try {
        stream = await whileAsking(() =>
          navigator.mediaDevices.getUserMedia({ audio: CALL_AUDIO, video: withCamera }),
        )
      } catch (error) {
        const name = (error as { name?: string }).name
        if (!withCamera || name === 'NotAllowedError') throw error
        stream = await whileAsking(() => navigator.mediaDevices.getUserMedia({ audio: CALL_AUDIO }))
        setNotice(`${deviceError(error, 'camera')} Joined with mic only.`)
      }

      localStream.current = stream
      setOn(true)
      setCam(stream.getVideoTracks().length > 0)
      setMuted(false)
      for (const track of stream.getTracks()) publish(track, stream)
    } catch (error) {
      setNotice(deviceError(error, 'microphone'))
    } finally {
      setBusy(false)
    }
  }

  // The setup check's stream. Joined as soon as it arrives, and walked again
  // whenever its revision moves: a dead camera track comes off every
  // connection and its replacement goes on, which renegotiates on its own.
  const handoffStream = handoff?.stream ?? null
  const handoffRevision = handoff?.revision ?? 0
  useEffect(() => {
    const stream = handoffStream
    if (!stream) return
    if (localStream.current !== stream) {
      // Whatever this tab joined with before is replaced, not added to.
      const prior = localStream.current
      if (prior) {
        for (const track of prior.getTracks()) {
          unpublish(track)
          track.stop()
        }
      }
      localStream.current = stream
      wakeAudio()
      setNotice('')
      setOn(true)
      setMuted(false)
    }
    for (const connection of connections.current.values()) {
      for (const sender of connection.getSenders()) {
        if (sender.track && sender.track.readyState === 'ended') connection.removeTrack(sender)
      }
    }
    for (const track of stream.getTracks()) {
      if (track.readyState === 'ended') stream.removeTrack(track)
      else publish(track, stream)
    }
    setCam(stream.getVideoTracks().some((track) => track.readyState === 'live'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoffStream, handoffRevision])

  const handledJoin = useRef<object | null>(null)
  useEffect(() => {
    if (!autoJoin || handledJoin.current === autoJoin || !channel || locked || elsewhere) return
    handledJoin.current = autoJoin
    if (localStream.current) return
    void (async () => {
      if (autoJoin.ask) return join(true)
      if (!(await allowed('microphone'))) return
      await join(await allowed('camera'))
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoJoin, channel, locked, elsewhere])

  const toggleCamera = async () => {
    const call = localStream.current
    if (!call) return
    const current = call.getVideoTracks()
    if (current.length) {
      for (const track of current) {
        unpublish(track)
        track.stop()
        call.removeTrack(track)
      }
      setCam(false)
      return
    }
    setNotice('')
    setBusy(true)
    try {
      const fresh = await whileAsking(() => navigator.mediaDevices.getUserMedia({ video: true }))
      const [track] = fresh.getVideoTracks()
      // The call may have ended while the prompt was up.
      if (!track || localStream.current !== call) {
        fresh.getTracks().forEach((held) => held.stop())
        return
      }
      call.addTrack(track)
      publish(track, call)
      setCam(true)
    } catch (error) {
      setNotice(deviceError(error, 'camera'))
    } finally {
      setBusy(false)
    }
  }

  const leave = () => {
    // Drop our tracks but keep the connections, so leaving the call does not
    // also stop us hearing everybody else.
    const call = localStream.current
    if (call) {
      for (const track of call.getTracks()) {
        unpublish(track)
        track.stop()
      }
    }
    localStream.current = null
    setOn(false)
    setCam(false)
    setMuted(false)
  }

  // Hiding the panel mid call also hangs up, or our mic would stay live here
  // with no switch on screen to stop it.
  useEffect(() => {
    if (elsewhere && !locked) leave()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elsewhere])

  const toggleMute = () => {
    const next = !muted
    localStream.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next
    })
    setMuted(next)
  }

  const hearRoom = () => {
    wakeAudio()
    setSoundBlocked(false)
    setUnlock((prior) => prior + 1)
  }

  // Every seat gets a tile whether or not it is in the call, and the grid is
  // padded to the room's four seats rather than to an even row, so the camera
  // panel and the header roster state the same model: four seats, some of
  // them open. Before presence has synced there is still one seat: ours.
  const self = peers.find((peer) => peer.isSelf)
  const seats: Peer[] = [
    self ?? {
      userId: selfId,
      displayName: 'You',
      role: 'guest',
      colour: '#7c848c',
      profile: { name: 'You', face: null, background: 'brand' },
      isSelf: true,
    },
    ...others,
  ]
  // Somebody on an older build never says, so a stream is taken as presence.
  const inCall = (peerId: string) =>
    Boolean(streams[peerId]) && (media[peerId] ? media[peerId].on : true)
  const joined = others.filter((peer) => inCall(peer.userId)).length + (on ? 1 : 0)
  // A frame is only shown while it is current: a seat that stopped sharing or
  // went dark would otherwise freeze on its last picture and look live.
  const liveScreen = (peerId: string): string | undefined => {
    const frame = screens?.[peerId]
    const state = watch?.[peerId]
    if (!frame || state?.screen === false || state?.alive === false) return undefined
    return frame
  }
  const open = Math.max(0, SEATS - seats.length)

  // A switch that is on (muted, camera off) sits pressed into a recessed
  // well rather than turning red: red in the room is kept for failure, and a
  // muted mic is a choice. The slashed icon already says which way it is.
  const iconButton = (active: boolean) =>
    `press room-focus grid h-6 w-6 place-items-center rounded-md border disabled:opacity-50 ${
      active
        ? 'border-(--room-ink-4) bg-(--room-inset) text-ink'
        : 'border-line bg-surface text-ink-soft hover:bg-(--room-hover)'
    }`

  // Folded: the header alone, as its own tile, and it is the way back. No
  // tiles means no media elements, so no sound from this call either.
  if (elsewhere) {
    return (
      <section className="flex min-w-0 items-center gap-2 rounded-lg bg-surface-alt px-3 py-2">
        <span className="text-muted" aria-hidden>
          <MicOffIcon />
        </span>
        <h2 className="text-[12px] font-semibold text-ink">Call</h2>
        <span className="truncate text-[11px] text-muted">on another app</span>
        {onElsewhere && (
          <button
            type="button"
            onClick={() => onElsewhere(false)}
            title="Show the Arena.vie call"
            className="press room-focus ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink hover:bg-(--room-hover)"
          >
            <MicIcon />
            Use here
          </button>
        )}
      </section>
    )
  }

  return (
    // A tile of its own, so whatever height the drag gives it, the space
    // under the seats belongs to the call rather than reading as a hole in
    // the sidebar. The header is chrome in the control tone and stays put
    // while the seats scroll.
    <section className="flex h-full min-h-0 min-w-0 flex-col overflow-y-auto rounded-lg bg-(--room-reading)">
      <div className="sticky top-0 z-10 flex shrink-0 items-center gap-2 bg-surface-alt px-3 py-2">
        <span className="text-muted" aria-hidden>
          <MicIcon />
        </span>
        <h2 className="text-[12px] font-semibold text-ink">Call</h2>
        <span className="truncate text-[11px] tabular-nums text-muted">
          {joined === 0 ? 'nobody on' : `${joined} of ${SEATS} on`}
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {on ? (
            <>
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={muted}
                title={muted ? 'Unmute' : 'Mute'}
                className={iconButton(muted)}
              >
                {muted ? <MicOffIcon /> : <MicIcon />}
              </button>
              {locked ? (
                // Said rather than silently missing, so nobody hunts for the
                // camera switch mid interview.
                <span
                  className="inline-flex items-center gap-1 rounded-md px-1 text-[10px] font-semibold text-muted"
                  title="Camera stays on in a proctored interview"
                >
                  <ShieldIcon />
                  Camera on
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void toggleCamera()}
                    disabled={busy}
                    aria-pressed={!cam}
                    title={cam ? 'Camera off' : 'Camera on'}
                    className={iconButton(!cam)}
                  >
                    {cam ? <CameraIcon /> : <CameraOffIcon />}
                  </button>
                  <button
                    type="button"
                    onClick={leave}
                    title="Leave call"
                    className="press room-focus inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink hover:bg-(--room-hover)"
                  >
                    <HangUpIcon />
                    Leave
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void join(false)}
                disabled={!channel || busy}
                title="Join with mic"
                // Secondary to Submit, so neutral. Being on the call is the
                // live state, and the seat's ring is what shows it.
                className="press room-focus inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink hover:bg-(--room-hover) disabled:opacity-50"
              >
                <MicIcon />
                Join
              </button>
              <button
                type="button"
                onClick={() => void join(true)}
                disabled={!channel || busy}
                title="Join with camera"
                className={iconButton(false)}
              >
                <CameraIcon />
              </button>
            </>
          )}
          {onElsewhere && !locked && (
            <button
              type="button"
              onClick={() => onElsewhere(true)}
              title="Hide the call (on Google Meet, Zoom...)"
              aria-label="Hide the call"
              className={iconButton(false)}
            >
              <HideIcon />
            </button>
          )}
        </div>
      </div>

      {/* Four tiles, always. Two columns beside the editor; one band of four
          in the stacked layout, where vertical space is the scarce thing. */}
      <div className="grid shrink-0 grid-cols-4 gap-1.5 px-3 py-2.5 lg:grid-cols-2">
        {seats.map((seat) =>
          seat.isSelf ? (
            <Tile
              key={seat.userId || 'self'}
              seat={seat}
              stream={on ? localStream.current : null}
              inCall={on}
              muted={muted}
              revision={cam}
              self
              unlock={unlock}
            />
          ) : (
            <Tile
              key={seat.userId}
              seat={seat}
              stream={streams[seat.userId] ?? null}
              inCall={inCall(seat.userId)}
              muted={Boolean(media[seat.userId]?.muted)}
              watched={watch?.[seat.userId]}
              screen={watch ? liveScreen(seat.userId) : undefined}
              onZoom={setZoom}
              unlock={unlock}
              onBlocked={() => setSoundBlocked(true)}
            />
          ),
        )}
        {Array.from({ length: open }, (_, index) => (
          // A sleeping owl keeps the empty chair, so four tiles read as four
          // seats with some still free rather than as broken video.
          <div key={`open-${index}`} className="room-tile room-tile-open" title="Open seat">
            <Owl mood="sleep" size={30} motion="none" className="room-tile-owl" />
            <span className="truncate px-1 text-[10px] font-semibold text-muted">Open seat</span>
          </div>
        ))}
      </div>

      {soundBlocked && (
        <button
          type="button"
          onClick={hearRoom}
          className="press room-focus animate-fade-up mx-3 mb-2.5 flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1.5 text-left text-[11px] leading-4 font-semibold text-ink hover:bg-(--room-hover)"
        >
          <SpeakerIcon />
          Sound blocked. Click to hear.
        </button>
      )}

      {notice && (
        <p className="animate-fade-up mx-3 mb-2.5 shrink-0 rounded-md border border-hard/25 bg-hard/5 px-2 py-1.5 text-[11px] leading-4 text-hard">
          {notice}
        </p>
      )}

      {zoom && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
          role="dialog"
          aria-label="Candidate screen"
          onClick={() => setZoom(null)}
        >
          <img src={zoom} alt="Candidate screen" className="max-h-full max-w-full rounded-lg" />
          <span className="absolute top-3 right-4 text-[12px] text-white/70">Click to close</span>
        </div>
      )}
    </section>
  )
}

function Tile({
  seat,
  stream,
  inCall,
  muted,
  self = false,
  revision,
  watched,
  screen,
  onZoom,
  unlock,
  onBlocked,
}: {
  seat: Peer
  stream: MediaStream | null
  inCall: boolean
  muted: boolean
  self?: boolean
  revision?: unknown
  watched?: Watched
  /** The candidate's current screen frame. Interviewer only. */
  screen?: string
  onZoom?: (frame: string) => void
  unlock: number
  onBlocked?: () => void
}) {
  const { audioId, videoId } = useTracks(inCall ? stream : null, revision)
  const speaking = useSpeaking(inCall ? stream : null, muted ? null : audioId)
  const picture = inCall && Boolean(videoId)
  const away = watched?.away ?? null
  const lost = watched?.alive === false
  const lit = picture || Boolean(screen)
  const flagged = Boolean(watched && watched.flags > 0)
  const breakdown = watched ? summariseKinds(watched.kinds) : ''

  return (
    <div
      className={`room-tile animate-pop-in ${lit ? '' : 'room-tile-off'}`}
      style={{ ['--seat' as string]: seat.colour }}
    >
      {stream && inCall && (
        <Media
          stream={stream}
          videoId={videoId}
          self={self}
          visible={picture}
          unlock={unlock}
          onBlocked={onBlocked}
        />
      )}
      {screen && (
        // The screen is the tile when there is no camera, and sits in the
        // corner when there is one, so the interviewer never has to go
        // looking for it.
        <button
          type="button"
          onClick={() => onZoom?.(screen)}
          title="Screen, click to enlarge"
          className={
            picture
              ? 'absolute right-1 bottom-5 z-[1] aspect-video w-[42%] overflow-hidden rounded border border-white/50 shadow-[0_2px_8px_rgb(0_0_0/0.45)]'
              : 'absolute inset-0 cursor-zoom-in'
          }
        >
          <img src={screen} alt={`${seat.displayName}'s screen`} className="h-full w-full object-cover" />
        </button>
      )}
      {!picture && !screen && (
        <div className="absolute inset-x-0 top-0 bottom-3 grid place-items-center">
          {/* Their own avatar, in a ring of their seat colour. The ring is
              what the call state and the speaking pulse animate. */}
          <span className="room-avatar rounded-full" data-speaking={speaking} data-call={inCall}>
            <ProfileAvatar profile={seat.profile} size={30} />
          </span>
        </div>
      )}
      {watched && (
        // The interviewer's read on a proctored seat: what is wrong right now
        // on the left, the running flag count on the right. The count is
        // there from the start, at zero, so a clean seat says it is clean.
        <div className="absolute top-1 right-1 left-1 flex items-center gap-1">
          {lost ? (
            <span
              className="room-away rounded bg-(--room-danger-fill) px-1 text-[9px] leading-[14px] font-bold tracking-wide text-white uppercase"
              title="Tab stopped reporting"
            >
              No signal
            </span>
          ) : away ? (
            <span
              className="room-away rounded px-1 text-[9px] leading-[14px] font-bold tracking-wide text-white uppercase"
              title={away === 'tab' ? 'On another tab' : 'In another window'}
            >
              Away
            </span>
          ) : watched.setup ? (
            <span
              className="room-chip rounded px-1 text-[9px] leading-[14px] font-bold tracking-wide uppercase"
              title="Still on the setup check"
            >
              Setting up
            </span>
          ) : (
            watched.camera === false && (
              <span
                className="rounded bg-(--room-danger-fill) px-1 text-[9px] leading-[14px] font-bold tracking-wide text-white uppercase"
                title="Their camera is off"
              >
                No camera
              </span>
            )
          )}
          <span
            className={`ml-auto inline-flex items-center gap-0.5 rounded px-1 text-[9px] leading-[14px] font-bold tabular-nums ${
              flagged ? 'bg-(--room-danger-fill) text-white' : 'room-chip'
            }`}
            title={
              flagged
                ? `Proctoring: ${watched.flags} flag${watched.flags === 1 ? '' : 's'}${breakdown ? ` (${breakdown})` : ''}`
                : 'Proctoring: no flags'
            }
            aria-label={`Proctoring, ${watched.flags} flag${watched.flags === 1 ? '' : 's'}`}
          >
            {flagged ? <FlagIcon /> : <ShieldIcon />}
            {watched.flags}
          </span>
        </div>
      )}
      <span className="room-tile-ring" data-live={lit} data-speaking={speaking} />
      <span className="room-tile-name" data-live={lit}>
        {seat.role === 'owner' && (
          <span className="shrink-0 opacity-80" title="Host">
            <CrownIcon />
          </span>
        )}
        <span className="truncate">
          {seat.displayName}
          {self ? ' (you)' : ''}
        </span>
        {screen && (
          <span className="shrink-0 opacity-90" title="Sharing screen">
            <MonitorIcon />
          </span>
        )}
        {inCall && muted && (
          <span
            className="ml-auto shrink-0 opacity-80"
            title="Muted"
          >
            <MicOffIcon />
          </span>
        )}
      </span>
    </div>
  )
}

/**
 * The element that plays a seat, picture or not.
 *
 * It stays mounted for an audio-only seat, because it is also what plays the
 * sound, and it is re-pointed at the stream whenever the video track changes,
 * since an element that started on audio alone does not always pick up a
 * picture added later.
 */
function Media({
  stream,
  videoId,
  self,
  visible,
  unlock,
  onBlocked,
}: {
  stream: MediaStream
  videoId: string | null
  self: boolean
  visible: boolean
  unlock: number
  onBlocked?: () => void
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const blocked = useRef(onBlocked)
  blocked.current = onBlocked

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (element.srcObject !== stream || videoId) {
      element.srcObject = null
      element.srcObject = stream
    }
    element.play().catch((error: { name?: string }) => {
      if (error?.name === 'NotAllowedError') blocked.current?.()
    })
  }, [stream, videoId, unlock])

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      // Our own tile never plays our own voice back at us.
      muted={self}
      className={`h-full w-full object-cover ${visible ? '' : 'opacity-0'}`}
    />
  )
}

/* Icons are drawn to a 16px box and inherit currentColor. */

function CameraIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.5" y="4" width="9" height="8" rx="1.5" />
      <path d="M10.5 7.5 14.5 5v6l-4-2.5z" />
    </svg>
  )
}

function CameraOffIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.5" y="4" width="9" height="8" rx="1.5" />
      <path d="M10.5 7.5 14.5 5v6l-4-2.5z" />
      <path d="M2 14 14 2" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="1.5" width="4" height="7" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" />
    </svg>
  )
}

function MicOffIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="1.5" width="4" height="7" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" />
      <path d="M2 14 14 2" />
    </svg>
  )
}

function HangUpIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1.8 9.4c3.7-3.2 8.7-3.2 12.4 0l-1.5 1.9-2.4-.9v-1.6a8 8 0 0 0-4.6 0v1.6l-2.4.9z" />
    </svg>
  )
}

/** A chevron up into a bar: fold the panel away. */
function HideIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 3h10M4.5 10.5 8 7l3.5 3.5" />
    </svg>
  )
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5z" />
      <path d="M10.5 5.8a3 3 0 0 1 0 4.4M12.3 4a5.5 5.5 0 0 1 0 8" />
    </svg>
  )
}

function FlagIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="currentColor" aria-hidden>
      <path d="M3 1.5a.75.75 0 0 1 .75.75v.4h8.1a.6.6 0 0 1 .48.96L10.4 6.2l1.93 2.6a.6.6 0 0 1-.48.95h-8.1v4.5a.75.75 0 0 1-1.5 0V2.25A.75.75 0 0 1 3 1.5z" />
    </svg>
  )
}

function MonitorIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="9" rx="1.2" />
      <path d="M5.5 14h5M8 11.5V14" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.6-5 7-2.9-1.4-5-3.9-5-7V3.4z" />
    </svg>
  )
}

/** Filled, because at 11px a stroked crown turns to mush. */
function CrownIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
      <path d="M2 5.4l2.4 2 2.1-3.4a.6.6 0 0 1 1 0l2.1 3.4 2.4-2a.6.6 0 0 1 1 .6l-1.2 5.1a.6.6 0 0 1-.6.5H3.8a.6.6 0 0 1-.6-.5L2 6a.6.6 0 0 1 1-.6z" />
    </svg>
  )
}
