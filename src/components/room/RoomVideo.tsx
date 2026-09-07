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

  const teardown = () => {
    connections.current.forEach((connection) => connection.close())
    connections.current.clear()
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

    localStream.current?.getTracks().forEach((track) => {
      connection.addTrack(track, localStream.current as MediaStream)
    })

    connection.onicecandidate = (event) => {
      if (!event.candidate || !channel) return
      void channel.send({
        type: 'broadcast',
        event: SIGNAL,
        payload: {
          kind: 'ice',
          from: selfId,
          to: peerId,
          candidate: event.candidate.toJSON(),
        } satisfies Signal,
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
      }
    }

    return connection
  }

  // Signalling. Kept mounted whether or not the camera is on, so an incoming
  // offer from somebody who started first is not dropped.
  useEffect(() => {
    if (!channel) return
    channel.on('broadcast', { event: SIGNAL }, ({ payload }) => {
      const signal = payload as Signal
      if (!signal || signal.to !== selfId) return
      void (async () => {
        const connection = connectionFor(signal.from)
        try {
          if (signal.kind === 'offer') {
            await connection.setRemoteDescription({ type: 'offer', sdp: signal.sdp })
            const answer = await connection.createAnswer()
            await connection.setLocalDescription(answer)
            void channel.send({
              type: 'broadcast',
              event: SIGNAL,
              payload: {
                kind: 'answer',
                from: selfId,
                to: signal.from,
                sdp: answer.sdp ?? '',
              } satisfies Signal,
            })
          } else if (signal.kind === 'answer') {
            await connection.setRemoteDescription({ type: 'answer', sdp: signal.sdp })
          } else {
            await connection.addIceCandidate(signal.candidate)
          }
        } catch {
          // A candidate that arrives before its description is normal and
          // recoverable: the next one lands after setRemoteDescription.
        }
      })()
    })
  }, [channel, selfId])

  const start = async () => {
    setNotice('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      localStream.current = stream
      if (localRef.current) localRef.current.srcObject = stream
      setOn(true)

      // Offer to everyone already here. Only the lower id offers, so a pair
      // does not build two connections and glare on each other's offers.
      for (const peer of others) {
        if (selfId > peer.userId) continue
        const connection = connectionFor(peer.userId)
        const offer = await connection.createOffer()
        await connection.setLocalDescription(offer)
        void channel?.send({
          type: 'broadcast',
          event: SIGNAL,
          payload: {
            kind: 'offer',
            from: selfId,
            to: peer.userId,
            sdp: offer.sdp ?? '',
          } satisfies Signal,
        })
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
    teardown()
    setOn(false)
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

  // Every seat gets a tile whether or not its camera is running, so the panel
  // is the same height either way. Before presence has synced there is still
  // one seat to draw: ours.
  const self = peers.find((peer) => peer.isSelf)
  const seats: Peer[] = [
    self ?? { userId: selfId, displayName: 'You', role: 'guest', colour: '#7c848c', isSelf: true },
    ...others,
  ]
  const onCamera = Object.keys(streams).length + (on ? 1 : 0)

  return (
    <section className="shrink-0 border-b border-line bg-surface">
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-2">
        <h2 className="room-eyebrow text-muted">Camera</h2>
        <span className="text-[11px] tabular-nums text-muted">
          {onCamera === 0 ? 'nobody on' : `${onCamera} of ${seats.length} on`}
        </span>

        <div className="ml-auto flex items-center gap-1.5">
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
                className="press room-focus inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-surface-alt"
              >
                <CameraOffIcon />
                Stop
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void start()}
              disabled={!channel}
              className="press room-focus inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-50"
            >
              <CameraIcon />
              Start video
            </button>
          )}
        </div>
      </div>

      {/* Two columns always, padded out to a complete rectangle with open seat
          tiles. A lone tile stretched across the sidebar is what made the
          panel read as an empty box in the first place. */}
      <div className="grid max-w-[430px] grid-cols-2 gap-1.5 px-3 pb-2.5 lg:max-w-none">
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
        {Array.from({ length: (seats.length % 2 === 0 ? 0 : 1) }, (_, index) => (
          <div
            key={`open-${index}`}
            className="room-tile room-tile-open"
          >
            <span className="room-eyebrow text-muted/70">Open seat</span>
          </div>
        ))}
      </div>

      {notice && (
        <p className="animate-fade-up mx-3 mb-2.5 rounded-md border border-hard/25 bg-hard/5 px-2 py-1.5 text-[11px] leading-4 text-hard">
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
        <span className="truncate">
          {seat.displayName}
          {seat.isSelf ? ' (you)' : ''}
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {seat.role === 'owner' && <span className="room-eyebrow opacity-70">host</span>}
          {muted && (
            <span className="text-hard" title="Your microphone is muted">
              <MicOffIcon />
            </span>
          )}
        </span>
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

function MicOffIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="1.5" width="4" height="7" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" />
      <path d="M2 14 14 2" />
    </svg>
  )
}
