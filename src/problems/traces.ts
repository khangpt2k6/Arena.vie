/**
 * Small models of the design problems, so a design example can show what the
 * object holds after each call. A model replays a case's calls and answers
 * them the way the reference solution does. check_leetcode replays every case
 * of a level that draws one and holds those answers to the expected ones, so
 * a picture cannot drift from the problem it draws.
 *
 * Pure like ./diagrams.ts, which draws the states: calls in, plain data out.
 */
import type { DiagramTone } from './types'

/** One value drawn as a box. `dim` greys out what is spent, `note` sits under it. */
export interface Box {
  text: string
  tone?: DiagramTone
  dim?: boolean
  note?: string
}

/**
 * A labelled row of boxes. `chain` links them with arrows, `strip` sets them
 * edge to edge like a disk, with `axis` numbering the cells and `groups`
 * outlining every n of them. `empty` stands in for no boxes, `after` follows
 * the last one.
 */
export interface Row {
  label?: string
  boxes: Box[]
  join?: 'chain' | 'strip'
  axis?: boolean
  groups?: number
  empty?: string
  after?: string
}

/** A node of a drawn tree. */
export interface Branch {
  text: string
  tone?: DiagramTone
  note?: string
  children: Branch[]
}

/**
 * What the object holds: rows, and for a few problems a tree. An `outline`
 * tree is drawn like a file browser, one line per node, a `down` tree as
 * nodes and edges hanging from the root.
 */
export interface State {
  rows: Row[]
  tree?: { roots: Branch[]; style: 'outline' | 'down' }
}

interface Model {
  /** Answer one call, the constructor included, changing the state as the reference does. */
  call(name: string, args: unknown[]): unknown
  state(): State
}

interface ModelSpec {
  make: () => Model
  /** The state is a tree: draw it once, after the last call, not after each one. */
  last?: boolean
}

function unknownCall(name: string): never {
  throw new Error(`the model has no ${name}`)
}

/** Python's list.insert: a negative position counts from the end, and both ends clamp. */
function insertAt<T>(list: T[], position: number, item: T): void {
  let at = position < 0 ? position + list.length : position
  at = Math.max(0, Math.min(at, list.length))
  list.splice(at, 0, item)
}

function firstKey<K, V>(map: Map<K, V>): K {
  return map.keys().next().value as K
}

const TONES: DiagramTone[] = ['brand', 'cool', 'goal', 'dark', 'hot']

// ---- lists and stacks ------------------------------------------------------

class LinkedListModel implements Model {
  private values: number[] = []
  private read = -1
  private added = -1

  call(name: string, args: unknown[]): unknown {
    const [a, b] = args as number[]
    const values = this.values
    this.read = this.added = -1
    const insert = (index: number, value: number) => {
      values.splice(index, 0, value)
      this.added = index
      return null
    }
    switch (name) {
      case 'LinkedList':
        return null
      case 'get':
        if (a < 0 || a >= values.length) return -1
        this.read = a
        return values[a]
      case 'addAtHead':
        return insert(0, a)
      case 'addAtTail':
        return insert(values.length, a)
      case 'addAtIndex':
        return a < 0 || a > values.length ? null : insert(a, b)
      case 'deleteAtIndex':
        if (a >= 0 && a < values.length) values.splice(a, 1)
        return null
      case 'toList':
        return [...values]
      case 'reverse':
        values.reverse()
        return null
      case 'reverseBetween':
        values.splice(a, b - a + 1, ...values.slice(a, b + 1).reverse())
        return null
      case 'middle':
        if (!values.length) return -1
        this.read = Math.floor(values.length / 2)
        return values[this.read]
      case 'rotate': {
        if (values.length < 2) return null
        const k = ((a % values.length) + values.length) % values.length
        values.unshift(...values.splice(values.length - k))
        return null
      }
      case 'insertionSort':
        values.sort((x, y) => x - y)
        return null
      case 'deleteDuplicates': {
        // Only called on a sorted list, so copies of a value sit together.
        const counts = new Map<number, number>()
        for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
        values.splice(0, values.length, ...values.filter((value) => counts.get(value) === 1))
        return null
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const boxes = this.values.map((value, index): Box => ({
      text: String(value),
      tone: index === this.read ? 'brand' : index === this.added ? 'goal' : undefined,
    }))
    return { rows: [{ label: 'head', boxes, join: 'chain', empty: 'empty' }] }
  }
}

class MaxStackModel implements Model {
  private values: number[] = []
  private read = -1
  private pushed = false

  call(name: string, args: unknown[]): unknown {
    const values = this.values
    this.read = -1
    this.pushed = false
    const top = () => values.length - 1
    const max = () => values.lastIndexOf(Math.max(...values))
    switch (name) {
      case 'MaxStack':
        return null
      case 'push':
        values.push(args[0] as number)
        this.pushed = true
        return null
      case 'pop':
        if (!values.length) throw new Error('empty')
        return values.pop()
      case 'top':
        if (!values.length) throw new Error('empty')
        this.read = top()
        return values[this.read]
      case 'peekMax':
        if (!values.length) throw new Error('empty')
        this.read = max()
        return values[this.read]
      case 'popMax':
        if (!values.length) throw new Error('empty')
        return values.splice(max(), 1)[0]
    }
    return unknownCall(name)
  }

  state(): State {
    const last = this.values.length - 1
    const boxes = this.values.map((value, index): Box => ({
      text: String(value),
      tone: index === this.read ? 'brand' : this.pushed && index === last ? 'goal' : undefined,
      note: index === last ? 'top' : undefined,
    }))
    return { rows: [{ label: 'stack', boxes, empty: 'empty' }] }
  }
}

class KthLargestModel implements Model {
  private k = 0
  private kept: number[] = [] // the k largest so far, smallest first
  private added: number | null = null

  call(name: string, args: unknown[]): unknown {
    this.added = null
    const keep = (value: number) => {
      const at = this.kept.findIndex((x) => x > value)
      this.kept.splice(at === -1 ? this.kept.length : at, 0, value)
    }
    switch (name) {
      case 'KthLargest': {
        this.k = args[0] as number
        for (const value of args[1] as number[]) keep(value)
        this.kept.splice(0, Math.max(0, this.kept.length - this.k))
        return null
      }
      case 'add': {
        const value = args[0] as number
        if (this.kept.length < this.k) {
          keep(value)
          this.added = value
        } else if (value > this.kept[0]) {
          this.kept.shift()
          keep(value)
          this.added = value
        }
        return this.kept[0]
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const fresh = this.added !== null ? this.kept.lastIndexOf(this.added) : -1
    const boxes = this.kept.map((value, index): Box => ({
      text: String(value),
      tone: index === 0 ? 'brand' : index === fresh ? 'goal' : undefined,
      note: index === 0 ? 'k-th' : undefined,
    }))
    return { rows: [{ label: `${this.k} largest`, boxes, empty: 'empty' }] }
  }
}

class UnionIteratorModel implements Model {
  private lists: number[][] = []
  private read: number[] = [] // values taken from each input, the lookahead included
  private waiting: boolean[] = [] // whether that input's lookahead is in the heap
  private out: number[] = []

  private refill(index: number): void {
    this.waiting[index] = this.read[index] < this.lists[index].length
    if (this.waiting[index]) this.read[index] += 1
  }

  private lookahead(index: number): number {
    return this.lists[index][this.read[index] - 1]
  }

  /** The input whose lookahead the heap pops next: the smallest value, then the lowest index. */
  private smallest(): number {
    let best = -1
    this.lists.forEach((_, index) => {
      if (this.waiting[index] && (best === -1 || this.lookahead(index) < this.lookahead(best))) best = index
    })
    return best
  }

  call(name: string, args: unknown[]): unknown {
    switch (name) {
      case 'UnionIterator': {
        // Level 1 passes two lists, level 2 one list of lists.
        const first = args[0]
        this.lists = (args.length === 1 && Array.isArray(first) && first.length && Array.isArray(first[0]) ? first : args) as number[][]
        this.read = this.lists.map(() => 0)
        this.waiting = this.lists.map(() => false)
        this.lists.forEach((_, index) => this.refill(index))
        return null
      }
      case 'hasNext':
        return this.smallest() !== -1
      case 'next': {
        const index = this.smallest()
        if (index === -1) throw new Error('no elements left')
        const value = this.lookahead(index)
        this.refill(index)
        for (let other = this.smallest(); other !== -1 && this.lookahead(other) === value; other = this.smallest()) {
          this.refill(other)
        }
        this.out.push(value)
        return value
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const next = this.smallest()
    const rows: Row[] = this.lists.map((list, index) => ({
      label: `list ${index + 1}`,
      join: 'strip',
      empty: 'empty',
      boxes: list.map((value, at): Box => {
        const ahead = at === this.read[index] - 1 && this.waiting[index]
        if (ahead) return { text: String(value), tone: index === next ? 'brand' : 'soft' }
        return { text: String(value), dim: at < this.read[index] }
      }),
    }))
    const last = this.out.length - 1
    rows.push({ label: 'out', boxes: this.out.map((value, at) => ({ text: String(value), tone: at === last ? 'goal' : undefined })), empty: 'nothing yet' })
    return { rows }
  }
}

// ---- caches ------------------------------------------------------------------

class LruModel implements Model {
  private capacity = 0
  private entries = new Map<number, number>() // least recently used first
  private deadline = new Map<number, number>() // only keys put with a TTL
  private now = 0
  private timed = false
  private hits = 0
  private misses = 0
  private evictions = 0
  private expirations = 0
  private used: number | null = null
  private stored: number | null = null

  private expire(): void {
    for (const [key, end] of this.deadline) {
      if (end > this.now) continue
      this.deadline.delete(key)
      this.entries.delete(key)
      this.expirations += 1
    }
  }

  private evict(): void {
    const key = firstKey(this.entries)
    this.entries.delete(key)
    this.deadline.delete(key)
    this.evictions += 1
  }

  private store(key: number, value: number): void {
    if (this.entries.has(key)) this.entries.delete(key)
    else if (this.entries.size === this.capacity) this.evict()
    this.entries.set(key, value)
    this.stored = key
  }

  call(name: string, args: unknown[]): unknown {
    const [a, b, c] = args as number[]
    this.used = this.stored = null
    if (name !== 'LRUCache') this.expire()
    switch (name) {
      case 'LRUCache':
        this.capacity = a
        return null
      case 'get': {
        const value = this.entries.get(a)
        if (value === undefined) {
          this.misses += 1
          return -1
        }
        this.hits += 1
        this.entries.delete(a)
        this.entries.set(a, value)
        this.used = a
        return value
      }
      case 'put':
        this.store(a, b)
        this.deadline.delete(a)
        return null
      case 'advance':
        this.now += a
        this.expire()
        return null
      case 'putWithTtl':
        this.timed = true
        this.store(a, b)
        this.deadline.set(a, this.now + c)
        return null
      case 'stats':
        return [this.hits, this.misses, this.evictions, this.expirations]
      case 'resize': {
        this.capacity = a
        let evicted = 0
        while (this.entries.size > a) {
          this.evict()
          evicted += 1
        }
        return evicted
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const boxes = [...this.entries].map(([key, value]): Box => {
      const end = this.deadline.get(key)
      return {
        text: `${key}=${value}`,
        tone: key === this.used ? 'brand' : key === this.stored ? 'goal' : undefined,
        note: end !== undefined ? `ends t=${end}` : undefined,
      }
    })
    const after = this.timed || this.now ? `MRU, now t=${this.now}` : 'MRU'
    return { rows: [{ label: 'LRU', boxes, join: 'chain', empty: 'empty', after: boxes.length ? after : undefined }] }
  }
}

class LfuModel implements Model {
  private capacity = 0
  private values = new Map<number, number>()
  private counts = new Map<number, number>()
  private buckets = new Map<number, number[]>() // count -> keys, oldest use first
  private low = 0
  private used: number | null = null
  private stored: number | null = null

  private bucket(count: number): number[] {
    let keys = this.buckets.get(count)
    if (!keys) this.buckets.set(count, (keys = []))
    return keys
  }

  private touch(key: number): void {
    const count = this.counts.get(key)!
    const keys = this.bucket(count)
    keys.splice(keys.indexOf(key), 1)
    if (!keys.length) {
      this.buckets.delete(count)
      if (this.low === count) this.low = count + 1
    }
    this.counts.set(key, count + 1)
    this.bucket(count + 1).push(key)
  }

  call(name: string, args: unknown[]): unknown {
    const [key, value] = args as number[]
    this.used = this.stored = null
    switch (name) {
      case 'LFUCache':
        this.capacity = key
        return null
      case 'get':
        if (!this.values.has(key)) return -1
        this.touch(key)
        this.used = key
        return this.values.get(key)
      case 'put': {
        if (this.capacity <= 0) return null
        this.stored = key
        if (this.values.has(key)) {
          this.values.set(key, value)
          this.touch(key)
          return null
        }
        if (this.values.size >= this.capacity) {
          const keys = this.bucket(this.low)
          const old = keys.shift()!
          if (!keys.length) this.buckets.delete(this.low)
          this.values.delete(old)
          this.counts.delete(old)
        }
        this.values.set(key, value)
        this.counts.set(key, 1)
        this.bucket(1).push(key)
        this.low = 1
        return null
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const counts = [...this.buckets.keys()].sort((a, b) => a - b)
    const rows: Row[] = counts.map((count) => ({
      label: `${count} use${count === 1 ? '' : 's'}`,
      boxes: this.buckets.get(count)!.map((key): Box => ({
        text: `${key}=${this.values.get(key)}`,
        tone: key === this.used ? 'brand' : key === this.stored ? 'goal' : undefined,
      })),
    }))
    return { rows: rows.length ? rows : [{ label: 'cache', boxes: [], empty: 'empty' }] }
  }
}

// ---- disks and downloads ------------------------------------------------------

class BlockAllocatorModel implements Model {
  private owner: (number | null)[] = []
  private files: number[] = [] // file ids in the order they first got blocks

  private runs(): [number, number][] {
    const runs: [number, number][] = []
    this.owner.forEach((file, index) => {
      if (file !== null) return
      const last = runs[runs.length - 1]
      if (last && last[0] + last[1] === index) last[1] += 1
      else runs.push([index, 1])
    })
    return runs
  }

  private give(start: number, count: number, file: number): void {
    for (let at = start; at < start + count; at += 1) this.owner[at] = file
    if (count > 0 && !this.files.includes(file)) this.files.push(file)
  }

  call(name: string, args: unknown[]): unknown {
    const [size, file] = args as number[]
    switch (name) {
      case 'BlockAllocator':
        this.owner = Array.from({ length: size }, () => null)
        return null
      case 'free': {
        let freed = 0
        this.owner.forEach((owner, index) => {
          if (owner !== args[0]) return
          this.owner[index] = null
          freed += 1
        })
        return freed
      }
      case 'allocate': {
        // First fit: the leftmost free run long enough.
        const run = this.runs().find(([, length]) => length >= size)
        if (!run) return -1
        this.give(run[0], size, file)
        return run[0]
      }
      case 'freeBlocks':
        return this.owner.filter((owner) => owner === null).length
      case 'largestFreeRun':
        return Math.max(0, ...this.runs().map(([, length]) => length))
      case 'allocateExtents': {
        const free = this.owner.filter((owner) => owner === null).length
        if (size > free) return []
        const taken: number[][] = []
        let left = size
        for (const [start, length] of this.runs()) {
          if (left <= 0) break
          const count = Math.min(left, length)
          this.give(start, count, file)
          taken.push([start, count])
          left -= count
        }
        return taken
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const boxes = this.owner.map((file): Box => {
      if (file === null) return { text: '' }
      return { text: String(file), tone: TONES[this.files.indexOf(file) % TONES.length] }
    })
    const free = this.owner.filter((file) => file === null).length
    return { rows: [{ label: 'disk', boxes, join: 'strip', axis: true, after: `${free} free` }] }
  }
}

class FileDownloaderModel implements Model {
  private size = 0
  private chunk = 1
  private ranges: [number, number][] = [] // bytes held, sorted, never touching
  private held = 0
  private fresh: [number, number] | null = null

  private *gaps(): Generator<[number, number]> {
    let nextFree = 0
    for (const [start, end] of this.ranges) {
      if (start > nextFree) yield [nextFree, start - 1]
      nextFree = end + 1
    }
    if (nextFree < this.size) yield [nextFree, this.size - 1]
  }

  call(name: string, args: unknown[]): unknown {
    const [a, b] = args as number[]
    this.fresh = null
    switch (name) {
      case 'FileDownloader':
        this.size = a
        this.chunk = b
        return null
      case 'receive': {
        // Fold in every range the piece overlaps or touches end to end.
        let added = b - a + 1
        let start = a
        let end = b
        const kept: [number, number][] = []
        for (const [s, e] of this.ranges) {
          if (e < a - 1 || s > b + 1) {
            kept.push([s, e])
            continue
          }
          const overlap = Math.min(e, b) - Math.max(s, a) + 1
          if (overlap > 0) added -= overlap
          start = Math.min(start, s)
          end = Math.max(end, e)
        }
        kept.push([start, end])
        this.ranges = kept.sort((x, y) => x[0] - y[0])
        this.held += added
        this.fresh = [a, b]
        return added
      }
      case 'isComplete':
        return this.held === this.size
      case 'missingChunks': {
        const missing: number[] = []
        for (const [start, end] of this.gaps()) {
          let first = Math.floor(start / this.chunk)
          if (missing.length && missing[missing.length - 1] === first) first += 1
          for (let c = first; c <= Math.floor(end / this.chunk); c += 1) missing.push(c)
        }
        return missing
      }
      case 'nextRequests': {
        const requests: number[][] = []
        if (a <= 0) return requests
        for (const [start, end] of this.gaps()) {
          for (let at = start; at <= end; ) {
            const stop = Math.min(end, (Math.floor(at / this.chunk) + 1) * this.chunk - 1)
            requests.push([at, stop])
            if (requests.length === a) return requests
            at = stop + 1
          }
        }
        return requests
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const after = `${this.held} of ${this.size} bytes`
    const has = (byte: number) => this.ranges.some(([s, e]) => s <= byte && byte <= e)
    if (this.size <= 48) {
      const boxes = Array.from({ length: this.size }, (_, byte): Box => {
        if (!has(byte)) return { text: '' }
        const fresh = this.fresh !== null && this.fresh[0] <= byte && byte <= this.fresh[1]
        return { text: '', tone: fresh ? 'goal' : 'brand' }
      })
      return { rows: [{ label: 'bytes', boxes, join: 'strip', axis: true, groups: this.chunk, after }] }
    }
    return { rows: [{ label: 'held', boxes: this.ranges.map(([s, e]) => ({ text: `${s} to ${e}`, tone: 'brand' })), empty: 'nothing', after }] }
  }
}

// ---- stores --------------------------------------------------------------------

interface Blob {
  staged: Map<string, string>
  committed: Map<string, string>
  list: string[] // the block ids of the committed version, in order
  etag: number
  lease: string | null
  until: number
}

class BlobStoreModel implements Model {
  private blobs = new Map<string, Blob>()
  private clock = 0
  private fresh: { blob: string; block?: string } | null = null

  private blob(name: string): Blob {
    let blob = this.blobs.get(name)
    if (!blob) this.blobs.set(name, (blob = { staged: new Map(), committed: new Map(), list: [], etag: -1, lease: null, until: 0 }))
    return blob
  }

  private activeLease(blob: Blob): string | null {
    return blob.lease !== null && this.clock < blob.until ? blob.lease : null
  }

  private commit(name: string, ids: string[]): boolean {
    const blob = this.blob(name)
    const blocks = new Map<string, string>()
    for (const id of ids) {
      // The staged block wins over a committed block with the same id.
      const data = blob.staged.get(id) ?? blob.committed.get(id)
      if (data === undefined) return false
      if (!blocks.has(id)) blocks.set(id, data)
    }
    blob.committed = blocks
    blob.list = [...ids]
    blob.staged = new Map()
    blob.etag = blob.etag === -1 ? 1 : blob.etag + 1
    this.fresh = { blob: name }
    return true
  }

  call(name: string, args: unknown[]): unknown {
    const [blobName, b, c] = args as [string, unknown, unknown]
    this.fresh = null
    switch (name) {
      case 'BlobStore':
        return null
      case 'stageBlock':
        this.blob(blobName).staged.set(b as string, c as string)
        this.fresh = { blob: blobName, block: b as string }
        return null
      case 'commitBlockList':
        if (this.activeLease(this.blob(blobName)) !== null) return false
        return this.commit(blobName, b as string[])
      case 'read': {
        const blob = this.blob(blobName)
        return blob.list.map((id) => blob.committed.get(id)).join('')
      }
      case 'getEtag':
        return this.blob(blobName).etag
      case 'commitIf': {
        const blob = this.blob(blobName)
        if (blob.etag !== c) return false
        if (this.activeLease(blob) !== null) return false
        return this.commit(blobName, b as string[])
      }
      case 'advance':
        this.clock += args[0] as number
        return null
      case 'acquireLease': {
        const blob = this.blob(blobName)
        if (blob.etag === -1) return false
        const holder = this.activeLease(blob)
        if (holder !== null && holder !== b) return false
        blob.lease = b as string
        blob.until = c === -1 ? Infinity : this.clock + (c as number)
        return true
      }
      case 'releaseLease': {
        const blob = this.blob(blobName)
        if (this.activeLease(blob) !== b) return false
        blob.lease = null
        return true
      }
      case 'commitWithLease':
        if (this.activeLease(this.blob(blobName)) !== c) return false
        return this.commit(blobName, b as string[])
    }
    return unknownCall(name)
  }

  state(): State {
    const rows: Row[] = []
    for (const [name, blob] of this.blobs) {
      if (blob.etag === -1 && !blob.staged.size) continue
      const lease = this.activeLease(blob)
      const after = [
        blob.etag === -1 ? '' : `etag ${blob.etag}`,
        lease === null ? '' : `lease ${lease}${blob.until === Infinity ? '' : ` until t=${blob.until}`}`,
      ].filter(Boolean)
      const committed = this.fresh?.blob === name && this.fresh.block === undefined
      rows.push({
        label: name,
        boxes: blob.list.map((id) => ({ text: `${id}=${blob.committed.get(id)}`, tone: committed ? 'brand' : undefined })),
        empty: 'no version yet',
        after: after.join(', ') || undefined,
      })
      if (blob.staged.size) {
        rows.push({
          label: `${name} staged`,
          boxes: [...blob.staged].map(([id, data]) => ({ text: `${id}=${data}`, tone: this.fresh?.blob === name && this.fresh.block === id ? 'goal' : 'soft' })),
        })
      }
    }
    if (this.clock && rows.length) rows[0].after = [rows[0].after, `now t=${this.clock}`].filter(Boolean).join(', ')
    return { rows: rows.length ? rows : [{ label: 'blobs', boxes: [], empty: 'none yet' }] }
  }
}

class KeyValueModel implements Model {
  private data = new Map<string, string>()
  private open: Map<string, string | null>[] = [] // null marks a delete
  private wrote: string | null = null

  private apply(changes: Map<string, string | null>): void {
    for (const [key, value] of changes) {
      if (value === null) this.data.delete(key)
      else this.data.set(key, value)
    }
  }

  private write(key: string, value: string | null): void {
    if (this.open.length) this.open[this.open.length - 1].set(key, value)
    else this.apply(new Map([[key, value]]))
    this.wrote = key
  }

  private read(key: string): string | null {
    for (let i = this.open.length - 1; i >= 0; i -= 1) {
      if (this.open[i].has(key)) return this.open[i].get(key)!
    }
    return this.data.get(key) ?? null
  }

  call(name: string, args: unknown[]): unknown {
    const [key, value] = args as string[]
    this.wrote = null
    switch (name) {
      case 'KeyValueStore':
        return null
      case 'set':
        this.write(key, value)
        return null
      case 'get':
        return this.read(key)
      case 'delete':
        if (this.read(key) === null) return false
        this.write(key, null)
        return true
      case 'begin':
        this.open.push(new Map())
        return null
      case 'commit': {
        const changes = this.open.pop()
        if (!changes) return false
        if (this.open.length) for (const [k, v] of changes) this.open[this.open.length - 1].set(k, v)
        else this.apply(changes)
        return true
      }
      case 'rollback':
        return this.open.pop() !== undefined
    }
    return unknownCall(name)
  }

  state(): State {
    const top = this.open.length - 1
    const box = (key: string, value: string | null, layer: number): Box => {
      const fresh = key === this.wrote && layer === top
      if (value === null) return { text: `${key} deleted`, tone: 'hot' }
      return { text: `${key}=${value}`, tone: fresh ? 'goal' : undefined }
    }
    const rows: Row[] = [{ label: 'committed', boxes: [...this.data].map(([k, v]) => box(k, v, -1)), empty: 'empty' }]
    this.open.forEach((changes, index) => {
      rows.push({ label: `tx ${index + 1}`, boxes: [...changes].map(([k, v]) => box(k, v, index)), empty: 'no changes yet' })
    })
    return { rows }
  }
}

class SnapshotMapModel implements Model {
  private histories = new Map<string, [number, number][]>() // key -> (snap id, value), -1 for removed
  private snapId = 0
  private seen: { key: string; at: number } | null = null

  private write(key: string, value: number): void {
    let history = this.histories.get(key)
    if (!history) this.histories.set(key, (history = []))
    const last = history[history.length - 1]
    if (last && last[0] === this.snapId) last[1] = value
    else history.push([this.snapId, value])
  }

  private latest(key: string): number {
    const history = this.histories.get(key)
    return history ? history[history.length - 1][1] : -1
  }

  call(name: string, args: unknown[]): unknown {
    const [key, value] = args as [string, number]
    this.seen = null
    switch (name) {
      case 'SnapshotMap':
        return null
      case 'put':
        this.write(key, value)
        return null
      case 'get':
        return this.latest(key)
      case 'snap':
        this.snapId += 1
        return this.snapId - 1
      case 'getAt': {
        const history = this.histories.get(key) ?? []
        let at = -1
        history.forEach(([id], index) => {
          if (id <= value) at = index
        })
        if (at === -1) return -1
        this.seen = { key, at }
        return history[at][1]
      }
      case 'remove':
        if (this.latest(key) === -1) return false
        this.write(key, -1)
        return true
    }
    return unknownCall(name)
  }

  state(): State {
    const rows: Row[] = [...this.histories].map(([key, history]) => ({
      label: key,
      boxes: history.map(([id, value], index): Box => {
        const seen = this.seen?.key === key && this.seen.at === index
        return {
          text: `snap ${id}: ${value === -1 ? 'gone' : value}`,
          tone: seen ? 'brand' : value === -1 ? 'hot' : id === this.snapId ? 'soft' : undefined,
        }
      }),
    }))
    rows.push({ label: 'next snap', boxes: [{ text: String(this.snapId), tone: 'soft' }] })
    return { rows }
  }
}

class CsatModel implements Model {
  private window = 0
  private queue: [number, string][] = [] // (timestamp, id), oldest first
  private score = new Map<string, number>()
  private sum = 0
  private counts = [0, 0, 0, 0, 0, 0]
  private latest: number | null = null
  private touched: string | null = null

  private advance(now: number): void {
    this.latest = now
    while (this.queue.length && now - this.queue[0][0] > this.window) {
      const [, id] = this.queue.shift()!
      const score = this.score.get(id)!
      this.score.delete(id)
      this.sum -= score
      this.counts[score] -= 1
    }
  }

  call(name: string, args: unknown[]): unknown {
    const [a, b, c] = args as [string, number, number]
    this.touched = null
    switch (name) {
      case 'CSATTracker':
        this.window = a as unknown as number
        return null
      case 'record':
        this.advance(c)
        this.queue.push([c, a])
        this.score.set(a, b)
        this.sum += b
        this.counts[b] += 1
        this.touched = a
        return null
      case 'getAverage': {
        this.advance(a as unknown as number)
        return this.score.size ? this.sum / this.score.size : 0
      }
      case 'update': {
        const old = this.score.get(a)
        if (old === undefined) return null
        this.score.set(a, b)
        this.sum += b - old
        this.counts[old] -= 1
        this.counts[b] += 1
        this.touched = a
        return null
      }
      case 'getPercentile': {
        this.advance(a as unknown as number)
        const n = this.score.size
        if (!n) return -1
        const rank = Math.floor((b * n + 99) / 100)
        let seen = 0
        for (let s = 1; s <= 5; s += 1) {
          seen += this.counts[s]
          if (seen >= rank) return s
        }
        return 5
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const boxes = this.queue.map(([time, id]): Box => ({
      text: `${id}=${this.score.get(id)}`,
      tone: id === this.touched ? 'goal' : undefined,
      note: `t=${time}`,
    }))
    const after = this.latest === null ? undefined : `now t=${this.latest}`
    return { rows: [{ label: `window ${this.window}`, boxes, empty: 'empty', after }] }
  }
}

// ---- trees ---------------------------------------------------------------------

class AutocompleteModel implements Model {
  private picks = new Map<string, number>() // every inserted word, with times selected

  private under(prefix: string): string[] {
    return [...this.picks.keys()].filter((word) => word.startsWith(prefix)).sort()
  }

  private insert(word: string): void {
    if (!this.picks.has(word)) this.picks.set(word, 0)
  }

  call(name: string, args: unknown[]): unknown {
    const [word, k] = args as [string, number]
    switch (name) {
      case 'Autocomplete':
        return null
      case 'insert':
        this.insert(word)
        return null
      case 'find':
        return this.under(word)
      case 'typeAhead':
        return [...word].map((_, i) => this.under(word.slice(0, i + 1)).slice(0, 3))
      case 'select':
        this.insert(word)
        this.picks.set(word, this.picks.get(word)! + 1)
        return null
      case 'top':
        return this.under(word)
          .sort((a, b) => this.picks.get(b)! - this.picks.get(a)! || (a < b ? -1 : a > b ? 1 : 0))
          .slice(0, k)
    }
    return unknownCall(name)
  }

  state(): State {
    const root: Branch = { text: '', children: [] }
    const words = [...this.picks.keys()].sort()
    for (const word of words) {
      let node = root
      for (const letter of word) {
        let next = node.children.find((child) => child.text === letter)
        if (!next) node.children.push((next = { text: letter, children: [] }))
        node = next
      }
      node.tone = 'goal'
    }
    const sortTree = (node: Branch) => {
      node.children.sort((a, b) => (a.text < b.text ? -1 : 1))
      node.children.forEach(sortTree)
    }
    sortTree(root)
    const boxes = words.map((word): Box => {
      const picks = this.picks.get(word)!
      return { text: word, tone: 'goal', note: picks ? `picked ${picks}` : undefined }
    })
    return { rows: [{ label: 'words', boxes, empty: 'none' }], tree: { roots: [root], style: 'down' } }
  }
}

interface FsNode {
  file: boolean
  children: Map<string, FsNode>
  content: string[]
}

function splitPath(path: string): string[] {
  return path.split('/').filter(Boolean)
}

class FileSystemModel implements Model {
  private root: FsNode = { file: false, children: new Map(), content: [] }

  private find(path: string): FsNode | null {
    let node = this.root
    for (const name of splitPath(path)) {
      const next = node.children.get(name)
      if (node.file || !next) return null
      node = next
    }
    return node
  }

  private walk(names: string[]): FsNode {
    let node = this.root
    for (const name of names) {
      let next = node.children.get(name)
      if (!next) node.children.set(name, (next = { file: false, children: new Map(), content: [] }))
      node = next
    }
    return node
  }

  private parentOf(names: string[]): FsNode | null {
    return this.find('/' + names.slice(0, -1).join('/'))
  }

  call(name: string, args: unknown[]): unknown {
    const [path, other] = args as string[]
    switch (name) {
      case 'FileSystem':
        return null
      case 'ls': {
        const node = this.find(path)
        if (!node) throw new Error('no such path')
        return node.file ? [splitPath(path).pop()] : [...node.children.keys()].sort()
      }
      case 'mkdir':
        this.walk(splitPath(path))
        return null
      case 'addContentToFile': {
        const names = splitPath(path)
        const parent = this.walk(names.slice(0, -1))
        const file = names[names.length - 1]
        if (!parent.children.has(file)) parent.children.set(file, { file: true, children: new Map(), content: [] })
        parent.children.get(file)!.content.push(other)
        return null
      }
      case 'readContentFromFile': {
        const node = this.find(path)
        if (!node) throw new Error('no such file')
        return node.content.join('')
      }
      case 'rm': {
        const names = splitPath(path)
        const parent = this.parentOf(names)
        if (!parent || parent.file || !parent.children.has(names[names.length - 1])) return false
        parent.children.delete(names[names.length - 1])
        return true
      }
      case 'du': {
        const node = this.find(path)
        if (!node) return -1
        let total = 0
        const stack = [node]
        while (stack.length) {
          const current = stack.pop()!
          if (current.file) total += current.content.join('').length
          stack.push(...current.children.values())
        }
        return total
      }
      case 'mv': {
        const source = splitPath(path)
        const target = splitPath(other)
        // A directory cannot move inside itself, and "/" never moves.
        if (!source.length || source.every((part, i) => target[i] === part)) return false
        const from = this.parentOf(source)
        const name = source[source.length - 1]
        if (!from || from.file || !from.children.has(name)) return false
        const to = this.parentOf(target)
        if (!to || to.file || to.children.has(target[target.length - 1])) return false
        to.children.set(target[target.length - 1], from.children.get(name)!)
        from.children.delete(name)
        return true
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const clip = (text: string) => (text.length > 18 ? `${text.slice(0, 17)}…` : text)
    const branch = (name: string, node: FsNode): Branch => ({
      text: node.file ? name : `${name}/`,
      tone: node.file ? 'soft' : undefined,
      note: node.file ? JSON.stringify(clip(node.content.join(''))) : undefined,
      children: [...node.children.keys()].sort().map((child) => branch(child, node.children.get(child)!)),
    })
    const root = branch('', this.root)
    root.text = '/'
    return { rows: [], tree: { roots: [root], style: 'outline' } }
  }
}

interface TodoItem {
  id: number
  text: string
  done: boolean
  parent: TodoItem | null
  children: TodoItem[]
}

class TodoListModel implements Model {
  private root: TodoItem = { id: 0, text: '', done: false, parent: null, children: [] }
  private items = new Map<number, TodoItem>()
  private nextId = 1

  private item(id: number): TodoItem {
    const item = this.items.get(id)
    if (!item) throw new Error('no such item')
    return item
  }

  private insert(parent: TodoItem, text: string, position: number): number {
    const item: TodoItem = { id: this.nextId++, text, done: false, parent, children: [] }
    insertAt(parent.children, position, item)
    this.items.set(item.id, item)
    return item.id
  }

  call(name: string, args: unknown[]): unknown {
    const [a, b, c] = args as [unknown, unknown, unknown]
    switch (name) {
      case 'TodoList':
        return null
      case 'add':
        return this.insert(this.root, a as string, b as number)
      case 'markDone':
        this.item(a as number).done = true
        return null
      case 'markUndone':
        this.item(a as number).done = false
        return null
      case 'render': {
        const lines: string[] = []
        const visit = (item: TodoItem, depth: number) => {
          lines.push(`${'  '.repeat(depth)}${item.done ? '[x] ' : '[ ] '}${item.text}`)
          item.children.forEach((child) => visit(child, depth + 1))
        }
        this.root.children.forEach((child) => visit(child, 0))
        return lines
      }
      case 'addChild':
        return this.insert(this.item(a as number), b as string, c as number)
      case 'removeItem': {
        const item = this.items.get(a as number)
        if (!item) return false
        item.parent!.children.splice(item.parent!.children.indexOf(item), 1)
        const stack = [item]
        while (stack.length) {
          const node = stack.pop()!
          this.items.delete(node.id)
          stack.push(...node.children)
        }
        return true
      }
      case 'indent': {
        const item = this.item(a as number)
        const siblings = item.parent!.children
        const index = siblings.indexOf(item)
        if (index === 0) return false
        const above = siblings[index - 1]
        siblings.splice(index, 1)
        above.children.push(item)
        item.parent = above
        return true
      }
      case 'outdent': {
        const item = this.item(a as number)
        const parent = item.parent!
        if (parent === this.root) return false
        const grand = parent.parent!
        parent.children.splice(parent.children.indexOf(item), 1)
        grand.children.splice(grand.children.indexOf(parent) + 1, 0, item)
        item.parent = grand
        return true
      }
    }
    return unknownCall(name)
  }

  state(): State {
    const branch = (item: TodoItem): Branch => ({
      text: `${item.done ? '[x]' : '[ ]'} ${item.text}`,
      tone: item.done ? 'cool' : undefined,
      note: `id ${item.id}`,
      children: item.children.map(branch),
    })
    if (!this.root.children.length) return { rows: [{ label: 'list', boxes: [], empty: 'empty' }] }
    return { rows: [], tree: { roots: this.root.children.map(branch), style: 'outline' } }
  }
}

const LEVELS = ['NONE', 'VIEW', 'COMMENT', 'EDIT', 'FULL_ACCESS']

class PagePermissionsModel implements Model {
  private parent = new Map<number, number>() // page -> parent page, 0 for a top level page
  private userGrants = new Map<number, Map<string, number>>()
  private groupGrants = new Map<number, Map<string, number>>()
  private groups = new Map<string, Set<string>>()
  private isolated = new Set<number>()

  private up(page: number): number {
    const parent = this.parent.get(page)
    if (parent === undefined) throw new Error('no such page')
    return parent
  }

  private grantOn(grants: Map<number, Map<string, number>>, page: number, who: string, level: string): void {
    let map = grants.get(page)
    if (!map) grants.set(page, (map = new Map()))
    map.set(who, LEVELS.indexOf(level))
  }

  call(name: string, args: unknown[]): unknown {
    const [a, b, c] = args as [unknown, unknown, unknown]
    switch (name) {
      case 'PagePermissions':
        return null
      case 'addPage':
        this.parent.set(a as number, b as number)
        return null
      case 'grant':
        this.grantOn(this.userGrants, a as number, b as string, c as string)
        return null
      case 'access': {
        const groups = this.groups.get(b as string) ?? new Set<string>()
        let best = 0
        for (let page = a as number; page !== 0; page = this.up(page)) {
          best = Math.max(best, this.userGrants.get(page)?.get(b as string) ?? 0)
          for (const group of groups) best = Math.max(best, this.groupGrants.get(page)?.get(group) ?? 0)
          if (this.isolated.has(page)) break
        }
        return LEVELS[best]
      }
      case 'addToGroup': {
        let set = this.groups.get(a as string)
        if (!set) this.groups.set(a as string, (set = new Set()))
        set.add(b as string)
        return null
      }
      case 'removeFromGroup':
        this.groups.get(a as string)?.delete(b as string)
        return null
      case 'grantGroup':
        this.grantOn(this.groupGrants, a as number, b as string, c as string)
        return null
      case 'stopInheriting':
        this.isolated.add(a as number)
        return null
      case 'movePage':
        for (let page = b as number; page !== 0; page = this.up(page)) if (page === a) return false
        this.parent.set(a as number, b as number)
        return true
    }
    return unknownCall(name)
  }

  state(): State {
    const pages = [...this.parent.keys()]
    const branch = (page: number): Branch => {
      const grants = [
        ...[...(this.userGrants.get(page) ?? [])].map(([user, rank]) => `${user} ${LEVELS[rank]}`),
        ...[...(this.groupGrants.get(page) ?? [])].map(([group, rank]) => `group ${group} ${LEVELS[rank]}`),
      ]
      if (this.isolated.has(page)) grants.unshift('no inherit')
      return {
        text: `page ${page}`,
        tone: this.isolated.has(page) ? 'dark' : undefined,
        note: grants.join(', ') || undefined,
        children: pages.filter((child) => this.parent.get(child) === page).map(branch),
      }
    }
    const roots = pages.filter((page) => !this.parent.has(this.parent.get(page)!)).map(branch)
    const members = [...this.groups].filter(([, set]) => set.size)
    const rows: Row[] = members.length
      ? [{ label: 'groups', boxes: members.map(([user, set]) => ({ text: `${user} in ${[...set].join(', ')}` })) }]
      : []
    if (!roots.length) return { rows: [{ label: 'pages', boxes: [], empty: 'none yet' }, ...rows] }
    return { rows, tree: { roots, style: 'outline' } }
  }
}

const MODELS: Record<string, ModelSpec> = {
  'linked-list': { make: () => new LinkedListModel() },
  'max-stack': { make: () => new MaxStackModel() },
  'kth-largest': { make: () => new KthLargestModel() },
  'union-iterator': { make: () => new UnionIteratorModel() },
  'lru-cache': { make: () => new LruModel() },
  'lfu-cache': { make: () => new LfuModel() },
  'block-allocator': { make: () => new BlockAllocatorModel() },
  'file-downloader': { make: () => new FileDownloaderModel() },
  'blob-store': { make: () => new BlobStoreModel() },
  'kv-transactions': { make: () => new KeyValueModel() },
  'snapshot-map': { make: () => new SnapshotMapModel() },
  'csat-window': { make: () => new CsatModel() },
  autocomplete: { make: () => new AutocompleteModel(), last: true },
  'file-system': { make: () => new FileSystemModel(), last: true },
  'todo-list': { make: () => new TodoListModel(), last: true },
  'page-permissions': { make: () => new PagePermissionsModel(), last: true },
}

export const TRACE_MODELS = Object.keys(MODELS)

export interface Replay {
  results: unknown[]
  states: State[]
  last: boolean
}

/** Replays a case's calls on a model: what each call returned and the state after it. Throws on a call the model cannot make. */
export function replay(model: string, ops: string[], args: unknown[][]): Replay {
  const spec = MODELS[model]
  if (!spec) throw new Error(`no trace model ${model}`)
  const object = spec.make()
  const results: unknown[] = []
  const states: State[] = []
  ops.forEach((op, index) => {
    const result = object.call(op, args[index] ?? [])
    results.push(result === undefined ? null : result)
    states.push(object.state())
  })
  return { results, states, last: spec.last ?? false }
}
