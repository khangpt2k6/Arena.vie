/**
 * Where replays live: IndexedDB, in this browser only.
 *
 * A round is a few dozen kilobytes and a review is a few dozen grades, too
 * much for localStorage next to everything else the site keeps there. When
 * IndexedDB is blocked the same calls work from memory, so a round played in
 * a private window can still be reviewed before the tab closes.
 *
 * When an account leaves the browser its rounds stay, but nobody else at this
 * computer is shown them.
 */
import { storeOwner } from '../storage'
import type { Grade, Replay } from './types'

const NAME = 'arena-replays'
const VERSION = 1
/** Rounds kept. The oldest go first. */
const KEEP = 40

export interface StoredReplay {
  id: string
  slug: string
  updatedAt: number
  /** The round still being played. Reset, or a new attempt, closes it. */
  open: 0 | 1
  /** The account it was played under. A guest's has none, until an account takes it along. */
  owner?: string
  replay: Replay
  /** Worked out by the review, so a list of rounds needs no grading. */
  result?: { score: number | null; passed: number; total: number; marks: Record<string, number> }
}

interface StoredGrade {
  key: string
  slug: string
  grade: Grade
}

const memory = { replays: new Map<string, StoredReplay>(), grades: new Map<string, StoredGrade>() }
let opening: Promise<IDBDatabase | null> | null = null

function database(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(NAME, VERSION)
      request.onupgradeneeded = () => {
        const replays = request.result.createObjectStore('replays', { keyPath: 'id' })
        replays.createIndex('slug', 'slug')
        replays.createIndex('updatedAt', 'updatedAt')
        request.result.createObjectStore('grades', { keyPath: 'key' }).createIndex('slug', 'slug')
      }
      request.onsuccess = () => {
        // Another tab with a newer version of the site needs this one to let go.
        request.result.onversionchange = () => request.result.close()
        resolve(request.result)
      }
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opening
}

function finished<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Runs `work` on one store, or `fallback` when there is no database or it fails. */
async function using<T>(
  store: 'replays' | 'grades',
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => Promise<T>,
  fallback: () => T,
): Promise<T> {
  const db = await database()
  if (!db) return fallback()
  try {
    return await work(db.transaction(store, mode).objectStore(store))
  } catch {
    return fallback()
  }
}

const isMine = (entry: StoredReplay): boolean => !entry.owner || entry.owner === storeOwner()

function find(id: string): Promise<StoredReplay | undefined> {
  return using('replays', 'readonly', (store) => finished(store.get(id) as IDBRequest<StoredReplay | undefined>), () => memory.replays.get(id))
}

export async function loadReplay(id: string): Promise<StoredReplay | undefined> {
  const entry = await find(id)
  return entry && isMine(entry) ? entry : undefined
}

function put(entry: StoredReplay): Promise<void> {
  return using(
    'replays',
    'readwrite',
    async (store) => {
      await finished(store.put(entry))
    },
    () => {
      memory.replays.set(entry.id, entry)
    },
  )
}

/** An account is about to leave, and takes the rounds that were nobody's along. */
export async function leaveRounds(account: string): Promise<void> {
  await using(
    'replays',
    'readwrite',
    async (store) => {
      const all = await finished(store.getAll() as IDBRequest<StoredReplay[]>)
      for (const entry of all) if (!entry.owner) await finished(store.put({ ...entry, owner: account }))
    },
    () => {
      for (const entry of memory.replays.values()) entry.owner ??= account
    },
  )
}

/** Every round of whoever is here, newest first. */
export async function listReplays(slug?: string): Promise<StoredReplay[]> {
  const all = await using(
    'replays',
    'readonly',
    (store) => finished((slug ? store.index('slug').getAll(slug) : store.getAll()) as IDBRequest<StoredReplay[]>),
    () => [...memory.replays.values()].filter((entry) => !slug || entry.slug === slug),
  )
  return all.filter(isMine).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function openRound(slug: string): Promise<Replay | undefined> {
  return (await listReplays(slug)).find((entry) => entry.open)?.replay
}

export async function saveReplay(replay: Replay, changes: Partial<Pick<StoredReplay, 'open' | 'result'>> = {}): Promise<void> {
  // Whoever it belonged to before keeps it: a page can save once more after its account has left.
  const known = await find(replay.id)
  const owner = known?.owner ?? storeOwner() ?? undefined
  const entry: StoredReplay = { open: 1, ...known, ...changes, id: replay.id, slug: replay.slug, updatedAt: Date.now(), owner, replay }
  await put(entry)
  if (!known) await prune()
}

/** Remembers what a review found without calling the round newer than it is. */
export async function saveResult(id: string, result: NonNullable<StoredReplay['result']>, quiz?: Replay['quiz']): Promise<void> {
  const known = await loadReplay(id)
  if (!known) return
  await put({ ...known, result, replay: quiz ? { ...known.replay, quiz } : known.replay })
}

export async function closeRound(id: string): Promise<void> {
  const known = await loadReplay(id)
  if (known) await saveReplay(known.replay, { open: 0 })
}

export async function deleteReplay(id: string): Promise<void> {
  await using(
    'replays',
    'readwrite',
    async (store) => {
      await finished(store.delete(id))
    },
    () => {
      memory.replays.delete(id)
    },
  )
}

async function prune(): Promise<void> {
  for (const old of (await listReplays()).slice(KEEP)) await deleteReplay(old.id)
}

/** Grades already worked out for a problem, by position key. `suite` names the version of its tests. */
export async function loadGrades(slug: string, suite: string): Promise<Map<string, Grade>> {
  const prefix = `${slug}|${suite}|`
  const all = await using(
    'grades',
    'readonly',
    (store) => finished(store.index('slug').getAll(slug) as IDBRequest<StoredGrade[]>),
    () => [...memory.grades.values()].filter((entry) => entry.slug === slug),
  )
  return new Map(all.filter((entry) => entry.key.startsWith(prefix)).map((entry) => [entry.key.slice(prefix.length), entry.grade]))
}

export async function saveGrade(slug: string, suite: string, key: string, grade: Grade): Promise<void> {
  const entry: StoredGrade = { key: `${slug}|${suite}|${key}`, slug, grade }
  await using(
    'grades',
    'readwrite',
    async (store) => {
      await finished(store.put(entry))
    },
    () => {
      memory.grades.set(entry.key, entry)
    },
  )
}
