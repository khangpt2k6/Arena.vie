import { supabase } from '../supabase'
import { readMessages , readNote} from './api'
import type { RoomMessage } from './api'
import { readReplay, readTimeline } from './recorder'
import type { ReplayFrame, TimelineEntry } from './recorder'
import type { GradeReport } from './problem'

/**
 * Reading a session back after it is over.
 *
 * Everything here goes through policies written in terms of was_in_room rather
 * than holds_seat, so a person who has left still reaches their own sessions
 * and nobody reaches anybody else's. What each side sees differs on purpose:
 * the interviewer gets the whole timeline and every submission, a candidate
 * gets the document, the chat, the roster and their own runs.
 */

function client() {
  if (!supabase) throw new Error('This build has no Supabase credentials.')
  return supabase
}

export interface HistoryRow {
  roomId: string
  title: string
  problemSlug: string | null
  language: string
  role: 'owner' | 'guest'
  isOwner: boolean
  createdAt: number
  closedAt: number | null
  joinedAt: number
  leftAt: number | null
  seats: number
  messages: number
  submissions: number
  bestPassed: number
  bestTotal: number
  docSlices: number
  lastActivity: number
}

const time = (value: string | null): number | null => (value ? Date.parse(value) : null)

function toRow(row: Record<string, unknown>): HistoryRow {
  return {
    roomId: row.room_id as string,
    title: (row.title as string) || 'Interview',
    problemSlug: (row.problem_slug as string | null) ?? null,
    language: (row.language as string) ?? 'python',
    role: row.role as 'owner' | 'guest',
    isOwner: Boolean(row.is_owner),
    createdAt: Date.parse(row.created_at as string),
    closedAt: time(row.closed_at as string | null),
    joinedAt: Date.parse(row.joined_at as string),
    leftAt: time(row.left_at as string | null),
    seats: Number(row.seats ?? 0),
    messages: Number(row.messages ?? 0),
    submissions: Number(row.submissions ?? 0),
    bestPassed: Number(row.best_passed ?? 0),
    bestTotal: Number(row.best_total ?? 0),
    docSlices: Number(row.doc_slices ?? 0),
    lastActivity: Date.parse(row.last_activity as string),
  }
}

/** Every room the caller was ever seated in, newest first. */
export async function readHistory(limit = 60): Promise<HistoryRow[]> {
  const { data, error } = await client().rpc('room_history', { p_limit: limit })
  if (error) throw new Error(error.message)
  return ((data ?? []) as Record<string, unknown>[]).map(toRow)
}

/**
 * The summary for one room.
 *
 * PostgREST filters the rows a function returns, so this is the same rpc with
 * a where clause bolted on rather than a second endpoint. The review page used
 * to fetch the caller's entire history and pick one row out of it, which for
 * somebody with a hundred sessions meant a hundred rows of counted subqueries
 * to render one heading.
 */
export async function readHistoryRow(roomId: string): Promise<HistoryRow | null> {
  const { data, error } = await client()
    .rpc('room_history', { p_limit: 200 })
    .eq('room_id', roomId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toRow(data as Record<string, unknown>) : null
}

export interface HistoryParticipant {
  userId: string
  displayName: string
  role: 'owner' | 'guest'
  joinedAt: number
  leftAt: number | null
}

export interface HistorySubmission {
  id: number
  author: string | null
  byName: string
  kind: 'builtin' | 'authored'
  problemTitle: string
  passed: number
  total: number
  unrunnable: number
  timeMs: number
  source: string
  at: number
}

export interface RoomRecord {
  participants: HistoryParticipant[]
  submissions: HistorySubmission[]
  messages: RoomMessage[]
  timeline: TimelineEntry[]
  frames: ReplayFrame[]
  /** The interviewer's private notes. Empty for anyone but the owner. */
  notes: string
}

export async function readParticipants(roomId: string): Promise<HistoryParticipant[]> {
  const { data, error } = await client()
    .from('room_participants')
    .select('user_id, display_name, role, joined_at, left_at')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    userId: row.user_id as string,
    displayName: row.display_name as string,
    role: row.role as 'owner' | 'guest',
    joinedAt: Date.parse(row.joined_at as string),
    leftAt: time(row.left_at as string | null),
  }))
}

export async function readSubmissions(roomId: string): Promise<HistorySubmission[]> {
  const { data, error } = await client()
    .from('room_submissions')
    .select('id, author, by_name, kind, problem_title, passed, total, unrunnable, time_ms, source, at')
    .eq('room_id', roomId)
    .order('at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as number,
    author: (row.author as string | null) ?? null,
    byName: (row.by_name as string) || 'Someone',
    kind: row.kind as 'builtin' | 'authored',
    problemTitle: (row.problem_title as string) || '',
    passed: row.passed as number,
    total: row.total as number,
    unrunnable: row.unrunnable as number,
    timeMs: row.time_ms as number,
    source: (row.source as string) ?? '',
    at: Date.parse(row.at as string),
  }))
}

/**
 * Everything about one past session, in one round trip's worth of waiting.
 *
 * The five reads are independent and each is governed by its own policy, so a
 * candidate reviewing their own interview gets a full document and an empty
 * timeline rather than an error. `allSettled` is what makes that partial view
 * possible: one refusal must not blank the page.
 */
export async function readRoomRecord(roomId: string): Promise<RoomRecord> {
  const [participants, submissions, messages, timeline, frames, notes] = await Promise.allSettled([
    readParticipants(roomId),
    readSubmissions(roomId),
    readMessages(roomId),
    readTimeline(roomId),
    readReplay(roomId),
    readNote(roomId),
  ])
  const settled = <T>(result: PromiseSettledResult<T>, fallback: T): T =>
    result.status === 'fulfilled' ? result.value : fallback
  return {
    participants: settled(participants, []),
    submissions: settled(submissions, []),
    messages: settled(messages, []),
    timeline: settled(timeline, []),
    frames: settled(frames, []),
    notes: settled(notes, ''),
  }
}

/**
 * Files a graded run away with the code that earned it.
 *
 * Called after the grader finishes rather than instead of it, so a failure
 * here costs the record and not the result the room is looking at.
 */
export async function recordSubmission(
  roomId: string,
  author: string,
  report: GradeReport,
  source: string,
): Promise<void> {
  const { error } = await client().from('room_submissions').insert({
    room_id: roomId,
    author,
    by_name: report.by,
    kind: report.kind,
    problem_title: report.title,
    passed: report.passed,
    total: report.total,
    unrunnable: report.unrunnable,
    time_ms: Math.round(report.timeMs),
    // A room document is a screenful, not a repository, and truncating keeps
    // one runaway paste from making the history page unreadable.
    source: source.slice(0, 60000),
  })
  if (error) throw new Error(error.message)
}

// ---- how the pages say when --------------------------------------------

/** A date a person can place: today and yesterday by name, everything else dated. */
export function formatWhen(ms: number): string {
  const then = new Date(ms)
  const day = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const clock = then.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  if (day === today) return `Today ${clock}`
  if (day === today - 86400000) return `Yesterday ${clock}`
  return `${then.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} ${clock}`
}

/** A length of time, in the largest unit that still says something useful. */
export function formatSpan(ms: number): string {
  if (ms < 1000) return 'moments'
  const seconds = Math.round(ms / 1000)
  if (seconds < 90) return `${seconds}s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 90) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours}h ${rest}m` : `${hours}h`
}

// ---- throwing a session away ----------------------------------------------

/**
 * Deletes a room and everything recorded in it. Owner only.
 *
 * This is a real delete. Every room scoped table cascades off the room row, so
 * the chat, the replay log, the timeline, the submissions, the notes and the
 * scorecard go with it. A record kept after somebody asked for it to go is
 * worse than no record, which is why there is no soft delete here.
 */
export async function deleteRoom(roomId: string): Promise<boolean> {
  const { data, error } = await client().rpc('delete_room', { p_room: roomId })
  if (error) throw new Error(error.message)
  return Boolean(data)
}

/**
 * Drops a session from the caller's own history without deleting it.
 *
 * What a candidate can throw away is their own copy. The interviewer's record
 * of the same hour is theirs, including notes the candidate was never shown,
 * so this removes the seat record instead: the session leaves the list and the
 * document and chat stop being readable.
 */
export async function forgetRoom(roomId: string): Promise<boolean> {
  const { data, error } = await client().rpc('forget_room', { p_room: roomId })
  if (error) throw new Error(error.message)
  return Boolean(data)
}

/** Deletes the caller's own rooms that hold nothing. Returns how many went. */
export async function purgeEmptyRooms(): Promise<number> {
  const { data, error } = await client().rpc('purge_empty_rooms')
  if (error) throw new Error(error.message)
  return Number(data ?? 0)
}

/**
 * Would the server consider this room empty?
 *
 * Kept in step with purge_empty_rooms deliberately, so the count on the button
 * is the count that disappears. One condition is missing on purpose: whether
 * somebody else is still sitting in the room is not in this row, so the button
 * can overcount slightly and the number it reports afterwards is the real one.
 */
export function looksEmpty(row: HistoryRow): boolean {
  return (
    row.isOwner &&
    row.messages === 0 &&
    row.submissions === 0 &&
    row.docSlices === 0 &&
    Date.now() - row.createdAt > 10 * 60 * 1000
  )
}
