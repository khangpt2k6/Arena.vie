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
 * The session a room runs on.
 *
 * A candidate arrives with a room code and nothing else, so somebody with no
 * session gets an anonymous one here: no email, no password, no wait. The code
 * is what earns them a seat, through join_room. Supabase persists the anonymous
 * user, so a reload is the same person rather than a new stranger.
 *
 * Opening a room still takes a real account, which the lobby enforces, so a
 * room always has an owner who can sign back in and read its history.
 */
export function ensureSession(): Promise<string> {
  // One at a time. The lobby warms a session on the first keystroke of the
  // code, and a quick Join used to start a second sign in while the first was
  // still out: two anonymous users, the seat taken by one and the room read by
  // the other, and the room came back as "not available".
  inFlight ??= startSession().finally(() => {
    inFlight = null
  })
  return inFlight
}

let inFlight: Promise<string> | null = null

async function startSession(): Promise<string> {
  const api = client()
  const { data } = await api.auth.getSession()
  if (data.session) return data.session.user.id
  const { data: made, error } = await api.auth.signInAnonymously()
  if (error || !made.user) {
    // The project switch is off. Saying so beats a bare 422.
    if (error && /anonymous/i.test(error.message)) {
      throw new Error(
        'Joining without an account is switched off for this project. Turn on anonymous sign-ins in Supabase Auth, or sign in first.',
      )
    }
    throw new Error(error?.message ?? 'Could not start a guest session.')
  }
  return made.user.id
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

/**
 * The interviewer's private notes for a room.
 *
 * One row per room, owner only by policy, and deliberately never on realtime:
 * a candidate cannot read the notes or even see that they changed. Absent until
 * the owner first writes, so a missing row reads as an empty pad.
 */
export async function readNote(roomId: string): Promise<string> {
  const { data, error } = await client()
    .from('room_notes')
    .select('body')
    .eq('room_id', roomId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data?.body as string | undefined) ?? ''
}

export async function saveNote(roomId: string, body: string): Promise<void> {
  const { error } = await client()
    .from('room_notes')
    .upsert({ room_id: roomId, body }, { onConflict: 'room_id' })
  if (error) throw new Error(error.message)
}
