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

  return (
    <div className="shrink-0 border-b border-line p-2">
      <div className="flex items-center gap-2">
        {on ? (
          <>
            <button
              type="button"
              onClick={stop}
              className="press rounded-lg bg-hard px-2.5 py-1 text-[12px] font-medium text-white"
            >
              Stop video
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="press rounded-lg border border-line px-2.5 py-1 text-[12px] text-ink-soft hover:bg-surface-alt"
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void start()}
            disabled={!channel}
            className="press rounded-lg border border-line px-2.5 py-1 text-[12px] text-ink-soft hover:bg-surface-alt disabled:opacity-50"
          >
            Start video
          </button>
        )}
        <span className="ml-auto text-[11px] text-muted">
          {on ? `${Object.keys(streams).length + 1} on camera` : 'camera off'}
        </span>
      </div>

      {(on || Object.keys(streams).length > 0) && (
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <video
            ref={localRef}
            autoPlay
            playsInline
            muted
            className="aspect-video w-full rounded-lg bg-surface-alt object-cover"
          />
          {Object.entries(streams).map(([peerId, stream]) => (
            <RemoteVideo key={peerId} stream={stream} />
          ))}
        </div>
      )}

      {notice && <p className="mt-2 text-[11px] leading-4 text-hard">{notice}</p>}
    </div>
  )
}

function RemoteVideo({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      className="aspect-video w-full rounded-lg bg-surface-alt object-cover"
    />
  )
}
