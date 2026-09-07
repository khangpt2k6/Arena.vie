/**
 * The little bit of state that has to survive the hop from the lobby to the
 * room: which seat you took and what name you took it under.
 *
 * sessionStorage rather than a router state object, so a refresh inside the
 * room does not throw you back to the lobby. It is per tab, which is right:
 * two tabs may hold two different rooms.
 */

const KEY = 'oop-arena.room-seat.v1'

export interface Seat {
  roomId: string
  role: 'owner' | 'guest'
  displayName: string
  code: string
}

export function rememberSeat(seat: Seat): void {
  try {
    sessionStorage.setItem(KEY + ':' + seat.roomId, JSON.stringify(seat))
  } catch {
    // A blocked storage just means a refresh returns to the lobby.
  }
}

export function recallSeat(roomId: string): Seat | null {
  try {
    const raw = sessionStorage.getItem(KEY + ':' + roomId)
    return raw ? (JSON.parse(raw) as Seat) : null
  } catch {
    return null
  }
}

export function forgetSeat(roomId: string): void {
  try {
    sessionStorage.removeItem(KEY + ':' + roomId)
  } catch {
    // Nothing to clear.
  }
}
