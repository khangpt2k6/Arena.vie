import { useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Peer } from '../../lib/room/useRoomSession'

/**
 * Four way video as a WebRTC mesh, signalled over the room's broadcast channel.
 *
 * A mesh means every pair holds its own connection: four people is six
 * connections and three uploads each, which a laptop handles. It stops scaling
 * at about five, and past that the answer is an SFU, which is a server.
 *
 * Signalling is the only thing that goes through Supabase. Once a pair has
 * exchanged an offer, an answer and their ICE candidates, the audio and video
 * travel directly between the two browsers.
 */

const SIGNAL = 'webrtc'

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

interface Props {
  channel: RealtimeChannel | null
  selfId: string
  peers: Peer[]
}

export function RoomVideo({ channel, selfId, peers }: Props) {
  const [on, setOn] = useState(false)
  const [muted, setMuted] = useState(false)
  const [notice, setNotice] = useState('')
  const [streams, setStreams] = useState<Record<string, MediaStream>>({})

  const localRef = useRef<HTMLVideoElement>(null)
  const localStream = useRef<MediaStream | null>(null)
  const connections = useRef(new Map<string, RTCPeerConnection>())

  const others = peers.filter((peer) => !peer.isSelf && peer.userId)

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
    localStream.current?.getTracks().forEach((track) => track.stop())
    localStream.current = null
    setStreams({})
  }

  useEffect(() => teardown, [])

  // The self tile is mounted whether or not the camera is running, so the
  // stream is attached from an effect rather than at the moment it arrives.
  useEffect(() => {
    if (!localRef.current) return
    localRef.current.srcObject = on ? localStream.current : null
  }, [on])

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
    // again every time tracks change. Doing it here rather than in start()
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
      if (stream) setStreams((prior) => ({ ...prior, [peerId]: stream }))
    }

    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') {
        setNotice(
          'A direct connection failed, most likely a symmetric NAT. That needs a TURN relay, which this build does not have.',
        )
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

  // Signalling. Mounted whether or not our camera is on, because a peer who
  // starts first must still reach us.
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
  }, [channel, selfId])

  // Somebody joined after we started. They have no connection to us yet, and
  // creating one fires onnegotiationneeded, which sends them the offer.
  useEffect(() => {
    if (!on) return
    for (const peer of others) {
      if (!connections.current.has(peer.userId)) connectionFor(peer.userId)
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
  }, [on, others.map((peer) => peer.userId).join(',')])

  const start = async () => {
    setNotice('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      localStream.current = stream
      setOn(true)

      // Add our tracks to every connection, including ones that already exist
      // because a peer offered to us first. Each addTrack fires
      // onnegotiationneeded, so the offers go out without a loop here.
      for (const peer of others) {
        const connection = connectionFor(peer.userId)
        const senders = connection.getSenders()
        for (const track of stream.getTracks()) {
          if (senders.some((sender) => sender.track === track)) continue
          connection.addTrack(track, stream)
        }
      }
    } catch (error) {
      const name = (error as { name?: string }).name
      setNotice(
        name === 'NotAllowedError'
          ? 'The browser blocked the camera. Allow it for this site and try again.'
          : name === 'NotFoundError'
            ? 'No camera or microphone was found.'
            : 'Could not start the camera.',
      )
    }
  }

  const stop = () => {
    // Drop our tracks but keep the connections, so turning our own camera off
    // does not also stop us seeing everybody else.
    for (const connection of connections.current.values()) {
      for (const sender of connection.getSenders()) {
        if (sender.track) connection.removeTrack(sender)
      }
    }
    localStream.current?.getTracks().forEach((track) => track.stop())
    localStream.current = null
    setOn(false)
    setMuted(false)
    if (localRef.current) localRef.current.srcObject = null
  }

  const toggleMute = () => {
    const tracks = localStream.current?.getAudioTracks() ?? []
    const next = !muted
    tracks.forEach((track) => {
      track.enabled = !next
    })
    setMuted(next)
  }

  // Every seat gets a tile whether or not its camera is running, and the grid
  // is padded to the room's four seats rather than to an even row, so the
  // camera panel and the header roster state the same model: four seats, some
  // of them open. Before presence has synced there is still one seat: ours.
  const self = peers.find((peer) => peer.isSelf)
  const seats: Peer[] = [
    self ?? { userId: selfId, displayName: 'You', role: 'guest', colour: '#7c848c', isSelf: true },
    ...others,
  ]
  const onCamera = Object.keys(streams).length + (on ? 1 : 0)
  const open = Math.max(0, SEATS - seats.length)

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col overflow-y-auto bg-surface">
      <div className="flex shrink-0 items-center gap-2 px-3 pt-2.5 pb-2">
        <span className="text-muted" aria-hidden>
          <CameraIcon />
        </span>
        <h2 className="room-eyebrow text-muted">Camera</h2>
        <span className="truncate text-[11px] tabular-nums text-muted">
          {onCamera === 0 ? 'nobody on' : `${onCamera} of ${SEATS} on`}
        </span>

        {/* The one control that joins the call, on the row above the seats. */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {on ? (
            <>
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={muted}
                title={muted ? 'Unmute your microphone' : 'Mute your microphone'}
                className={`press room-focus grid h-6 w-6 place-items-center rounded-md border ${
                  muted
                    ? 'border-hard/40 bg-hard/10 text-hard'
                    : 'border-line bg-surface text-ink-soft hover:bg-surface-alt'
                }`}
              >
                {muted ? <MicOffIcon /> : <MicIcon />}
              </button>
              <button
                type="button"
                onClick={stop}
                title="Leave the call and stop your camera"
                className="press room-focus inline-flex items-center gap-1 rounded-md border border-hard/35 bg-hard/8 px-1.5 py-0.5 text-[11px] font-medium text-hard hover:bg-hard/15"
              >
                <CameraOffIcon />
                End call
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void start()}
              disabled={!channel}
              title="Start your camera and microphone for the room"
              className="press room-focus inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-50"
            >
              <CameraIcon />
              Call
            </button>
          )}
        </div>
      </div>

      {/* Four tiles, always. Two columns beside the editor; one band of four
          in the stacked layout, where vertical space is the scarce thing. */}
      <div className="grid shrink-0 grid-cols-4 gap-1.5 px-3 pb-2.5 lg:grid-cols-2">
        {seats.map((seat) => (
          <Tile
            key={seat.userId || 'self'}
            seat={seat}
            muted={seat.isSelf && muted}
            live={seat.isSelf ? on : Boolean(streams[seat.userId])}
          >
            {seat.isSelf ? (
              <video
                ref={localRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${on ? '' : 'hidden'}`}
              />
            ) : (
              streams[seat.userId] && <RemoteVideo stream={streams[seat.userId]} />
            )}
          </Tile>
        ))}
        {Array.from({ length: open }, (_, index) => (
          <div key={`open-${index}`} className="room-tile room-tile-open" title="Open seat">
            <span className="room-eyebrow truncate px-1 text-muted/70">Open</span>
          </div>
        ))}
      </div>

      {notice && (
        <p className="animate-fade-up mx-3 mb-2.5 shrink-0 rounded-md border border-hard/25 bg-hard/5 px-2 py-1.5 text-[11px] leading-4 text-hard">
          {notice}
        </p>
      )}
    </section>
  )
}

function Tile({
  seat,
  live,
  muted,
  children,
}: {
  seat: Peer
  live: boolean
  muted: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={`room-tile animate-pop-in ${live ? '' : 'room-tile-off'}`}
      style={{ ['--seat' as string]: seat.colour }}
    >
      {children}
      {!live && (
        <div className="absolute inset-x-0 top-0 bottom-3 grid place-items-center">
          <span
            className="grid h-7 w-7 place-items-center rounded-full text-[12px] font-semibold text-white"
            style={{ backgroundColor: seat.colour }}
          >
            {(seat.displayName || '?').slice(0, 1).toUpperCase()}
          </span>
        </div>
      )}
      <span className="room-tile-ring" data-live={live} />
      <span className="room-tile-name" data-live={live}>
        {seat.role === 'owner' && (
          <span className="shrink-0 opacity-80" title="Host of this room">
            <CrownIcon />
          </span>
        )}
        <span className="truncate">
          {seat.displayName}
          {seat.isSelf ? ' (you)' : ''}
        </span>
        {muted && (
          <span className="ml-auto shrink-0 text-hard" title="Your microphone is muted">
            <MicOffIcon />
          </span>
        )}
      </span>
    </div>
  )
}

function RemoteVideo({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return <video ref={ref} autoPlay playsInline className="h-full w-full object-cover" />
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

/** Filled, because at 11px a stroked crown turns to mush. */
function CrownIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
      <path d="M2 5.4l2.4 2 2.1-3.4a.6.6 0 0 1 1 0l2.1 3.4 2.4-2a.6.6 0 0 1 1 .6l-1.2 5.1a.6.6 0 0 1-.6.5H3.8a.6.6 0 0 1-.6-.5L2 6a.6.6 0 0 1 1-.6z" />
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
