// Each song owns the set of users who played it, so a play is O(1) and the
// analytics only sort. Each listener owns two Maps, one keyed by song in the
// order the songs were last played and one in the order they were starred.
// A Map keeps insertion order, and deleting a key then setting it again moves
// it to the end in O(1).

/** A song and the distinct users who have played it. */
class Song {
  #listeners = new Set()

  constructor(id, name) {
    this.id = id
    this.name = name
  }

  play(userId) {
    this.#listeners.add(userId) // a Set counts each user once
  }

  get listeners() {
    return this.#listeners.size
  }

  report() {
    return `${this.name} (${this.#listeners.size} unique listeners)`
  }
}

/**
 * Most unique listeners first, then name, then id. Names compare by
 * character code with < and >, the way Python compares strings, never with
 * localeCompare.
 */
function byRank(a, b) {
  if (a.listeners !== b.listeners) return b.listeners - a.listeners
  if (a.name !== b.name) return a.name < b.name ? -1 : 1
  return a.id - b.id
}

/**
 * Names of the last k songs added to a Map, newest first. A Map cannot be
 * walked backwards, so this copies its values: O(size), not O(k).
 */
function newestNames(songs, k) {
  const all = [...songs.values()]
  const names = []
  for (let at = all.length - 1; at >= 0 && names.length < k; at -= 1) names.push(all[at].name)
  return names
}

/** One user's history: what they played last, and what they starred. */
class Listener {
  #recent = new Map() // song id -> Song, least recent first
  #starred = new Map() // song id -> Song, oldest star first

  play(song) {
    this.#recent.delete(song.id) // a replay moves it to the front
    this.#recent.set(song.id, song)
  }

  recent(k) {
    return newestNames(this.#recent, k)
  }

  star(song) {
    if (this.#starred.has(song.id)) return false
    this.#starred.set(song.id, song)
    return true
  }

  unstar(songId) {
    return this.#starred.delete(songId)
  }

  starred(n) {
    return newestNames(this.#starred, n)
  }
}

class MusicPlayer {
  #songs = new Map() // id -> Song
  #listeners = new Map() // user id -> Listener

  // ---- level 1 ----------------------------------------------------------
  addSong(name) {
    const id = this.#songs.size + 1
    this.#songs.set(id, new Song(id, name))
    return id
  }

  playSong(songId, userId) {
    const song = this.#songs.get(songId)
    if (song === undefined) return `Error: Song ID ${songId} does not exist.`
    song.play(userId)
    this.#listener(userId).play(song)
    return ''
  }

  getAnalytics() {
    return [...this.#songs.values()].sort(byRank).map((song) => song.report())
  }

  // ---- level 2 ----------------------------------------------------------
  recentSongs(userId, k) {
    const listener = this.#listeners.get(userId)
    return listener ? listener.recent(k) : []
  }

  // ---- level 3 ----------------------------------------------------------
  starSong(userId, songId) {
    const song = this.#songs.get(songId)
    return song !== undefined && this.#listener(userId).star(song)
  }

  unstarSong(userId, songId) {
    const listener = this.#listeners.get(userId)
    return listener !== undefined && listener.unstar(songId)
  }

  lastStarred(userId, n) {
    const listener = this.#listeners.get(userId)
    return listener ? listener.starred(n) : []
  }

  /** The user's listener, created the first time they show up. */
  #listener(userId) {
    if (!this.#listeners.has(userId)) this.#listeners.set(userId, new Listener())
    return this.#listeners.get(userId)
  }
}
