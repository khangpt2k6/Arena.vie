import { supabase } from '../supabase'

export interface RoomHandle {
  roomId: string
  title: string
  problemSlug: string | null
  language: string
  role: 'owner' | 'guest'
  seatLimit: number
}

export interface RoomMessage {
  id: number
  userId: string
  body: string
  sentAt: number
}

function client() {
  if (!supabase) throw new Error('This build has no Supabase credentials.')
  return supabase
}

/**
 * Rooms are only reachable through these functions. The tables carry no policy
 * that would let a code be looked up, so a guest holding nothing but six
 * characters has to come through join_room.
 */

/**
 * The session a room runs on, which now has to be a real one.
 *
 * This used to call signInAnonymously, so a code was the only thing anyone
 * needed: the browser minted itself an account on the spot, with no address
 * and nothing to check it against. That is the door the allowlist exists to
 * shut, and leaving the call here would only move the failure later, to a
 * confusing permission error after a room appeared to open.
 *
 * Letting candidates in again is a matter of adding their address to
 * private.allowed_emails and to ALLOWED_EMAILS, not of restoring this.
 */
export async function ensureSession(): Promise<string> {
  const api = client()
  const { data } = await api.auth.getSession()
  if (!data.session) {
    throw new Error('Sign in with an approved account to use the interview rooms.')
  }
  if (!data.session.user.email) {
    throw new Error('This session has no verified email, so it cannot join a room.')
  }
  return data.session.user.id
}

export async function createRoom(
  title: string,
  problemSlug: string | null,
  displayName: string,
): Promise<{ roomId: string; code: string }> {
  const { data, error } = await client().rpc('create_room', {
    p_title: title,
    p_problem_slug: problemSlug,
    p_display_name: displayName,
  })
  if (error) throw new Error(error.message)
  const row = (data as { room_id: string; code: string }[])[0]
  return { roomId: row.room_id, code: row.code }
}

export async function joinRoom(code: string, displayName: string): Promise<RoomHandle> {
  const { data, error } = await client().rpc('join_room', {
    p_code: code,
    p_display_name: displayName,
  })
  if (error) {
    // The function raises with codes chosen so the UI can say something useful
    // rather than showing a Postgres message.
    if (error.code === '53300') throw new Error('That room already has four people in it.')
    if (error.code === 'P0002') throw new Error('No open room has that code.')
    throw new Error(error.message)
  }
  const row = (data as {
    room_id: string
    title: string
    problem_slug: string | null
    language: string
    role: 'owner' | 'guest'
    seat_limit: number
  }[])[0]
  return {
    roomId: row.room_id,
    title: row.title,
    problemSlug: row.problem_slug,
    language: row.language,
    role: row.role,
    seatLimit: row.seat_limit,
  }
}

export async function leaveRoom(roomId: string): Promise<void> {
  await client().rpc('leave_room', { p_room: roomId })
}

export async function closeRoom(roomId: string): Promise<boolean> {
  const { data } = await client().rpc('close_room', { p_room: roomId })
  return data === true
}

/** Reads back the room row, which is readable only once you hold a seat. */
export async function readRoom(roomId: string): Promise<{
  code: string
  title: string
  problemSlug: string | null
  docState: string | null
  closedAt: string | null
} | null> {
  const { data, error } = await client()
    .from('rooms')
    .select('code, title, problem_slug, doc_state, closed_at')
    .eq('id', roomId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return {
    code: data.code as string,
    title: data.title as string,
    problemSlug: (data.problem_slug as string | null) ?? null,
    docState: (data.doc_state as string | null) ?? null,
    closedAt: (data.closed_at as string | null) ?? null,
  }
}

/** Owner only, enforced by the rooms update policy. */
export async function setRoomProblem(roomId: string, slug: string | null): Promise<void> {
  const { error } = await client().from('rooms').update({ problem_slug: slug }).eq('id', roomId)
  if (error) throw new Error(error.message)
}

/**
 * Saves a snapshot of the document so a room survives everybody disconnecting.
 * Live editing never comes through here.
 */
export async function saveDoc(roomId: string, hex: string): Promise<void> {
  const { error } = await client()
    .from('rooms')
    .update({ doc_state: hex, doc_saved_at: new Date().toISOString() })
    .eq('id', roomId)
  if (error) throw new Error(error.message)
}

export async function readMessages(roomId: string): Promise<RoomMessage[]> {
  const { data, error } = await client()
    .from('room_messages')
    .select('id, user_id, body, sent_at')
    .eq('room_id', roomId)
    .order('sent_at', { ascending: true })
    .limit(500)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as number,
    userId: row.user_id as string,
    body: row.body as string,
    sentAt: Date.parse(row.sent_at as string),
  }))
}

export async function sendMessage(roomId: string, userId: string, body: string): Promise<void> {
  const trimmed = body.trim()
  if (!trimmed) return
  const { error } = await client()
    .from('room_messages')
    .insert({ room_id: roomId, user_id: userId, body: trimmed.slice(0, 4000) })
  if (error) throw new Error(error.message)
}
