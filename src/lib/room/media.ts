/**
 * Camera and microphone settings shared by the setup check and the call.
 *
 * The setup check is where a candidate first grants the camera and the mic,
 * and the stream it gets is handed straight to the call. Both have to ask for
 * the same thing, or the call would be running on audio it never chose.
 */

// Everyone in a room is usually on speakers, so echo cancellation is the
// setting that decides whether the call is usable at all.
export const CALL_AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

export type DeviceProblem = 'denied' | 'missing' | 'busy' | 'failed'

/** What went wrong with a getUserMedia call, in the four cases worth telling apart. */
export function deviceProblem(error: unknown): DeviceProblem {
  const name = (error as { name?: string } | null)?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing'
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy'
  return 'failed'
}

/** Whether this page can ask for a camera at all. Plain http, other than localhost, cannot. */
export function canAskForMedia(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

/**
 * Element fullscreen, where the browser has it. iPhone Safari does not: it
 * only fullscreens video elements, and an iframe without the permission
 * cannot either. Asking there would leave a candidate stuck on a step they
 * can never pass, so callers treat false as "skip it, and say so".
 */
export function fullscreenSupported(): boolean {
  return (
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled) &&
    typeof document.documentElement.requestFullscreen === 'function'
  )
}

/** Whole screen capture, where the browser has it. Mobile browsers mostly do not. */
export function screenShareSupported(): boolean {
  const media = (typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined) as
    | (MediaDevices & { getDisplayMedia?: unknown })
    | undefined
  return Boolean(media?.getDisplayMedia)
}
