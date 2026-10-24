// The bytes held so far are kept as disjoint ranges, sorted by start, in two
// parallel arrays so a binary search can find the ranges a new piece touches.
// A receive folds those ranges into one, and the bytes it adds are its length
// minus what the folded ranges already covered. The gaps between the ranges
// are the missing bytes, which is all the chunk questions need.

/** First index whose value is >= target (values ascending). */
const lowerBound = (values, target) => {
  let lo = 0
  let hi = values.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (values[mid] < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** First index whose value is > target (values ascending). */
const upperBound = (values, target) => {
  let lo = 0
  let hi = values.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (values[mid] <= target) lo = mid + 1
    else hi = mid
  }
  return lo
}

class FileDownloader {
  constructor(fileSize, chunkSize) {
    this.size = fileSize
    this.chunk = chunkSize
    this.starts = []
    this.ends = []
    this.held = 0
  }

  /** The missing bytes as [start, end] ranges, lowest first. */
  *gaps() {
    let nextFree = 0
    for (let i = 0; i < this.starts.length; i += 1) {
      if (this.starts[i] > nextFree) yield [nextFree, this.starts[i] - 1]
      nextFree = this.ends[i] + 1
    }
    if (nextFree < this.size) yield [nextFree, this.size - 1]
  }

  // ---- level 1 ----------------------------------------------------------
  receive(start, end) {
    // Ranges that overlap the new piece or touch it end to end.
    const lo = lowerBound(this.ends, start - 1)
    const hi = upperBound(this.starts, end + 1)
    let added = end - start + 1
    let newStart = start
    let newEnd = end
    for (let i = lo; i < hi; i += 1) {
      const a = this.starts[i]
      const b = this.ends[i]
      const overlap = Math.min(b, end) - Math.max(a, start) + 1
      if (overlap > 0) added -= overlap
      newStart = Math.min(newStart, a)
      newEnd = Math.max(newEnd, b)
    }
    this.starts.splice(lo, hi - lo, newStart)
    this.ends.splice(lo, hi - lo, newEnd)
    this.held += added
    return added
  }

  isComplete() {
    return this.held === this.size
  }

  // ---- level 2 ----------------------------------------------------------
  missingChunks() {
    const missing = []
    for (const [gapStart, gapEnd] of this.gaps()) {
      let first = Math.floor(gapStart / this.chunk)
      // The previous gap may already have named this chunk.
      if (missing.length > 0 && missing[missing.length - 1] === first) first += 1
      const last = Math.floor(gapEnd / this.chunk)
      for (let index = first; index <= last; index += 1) missing.push(index)
    }
    return missing
  }

  // ---- level 3 ----------------------------------------------------------
  nextRequests(k) {
    const requests = []
    if (k <= 0) return requests
    for (const [gapStart, gapEnd] of this.gaps()) {
      let at = gapStart
      while (at <= gapEnd) {
        const boundary = (Math.floor(at / this.chunk) + 1) * this.chunk - 1
        const stop = Math.min(gapEnd, boundary)
        requests.push([at, stop])
        if (requests.length === k) return requests
        at = stop + 1
      }
    }
    return requests
  }
}
