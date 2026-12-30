import type { Files, Patch } from './types'

/** The single splice that turns `before` into `after`. */
export function splice(before: string, after: string): { at: number; del: number; ins: string } {
  const max = Math.min(before.length, after.length)
  let at = 0
  while (at < max && before.charCodeAt(at) === after.charCodeAt(at)) at += 1
  let tail = 0
  while (tail < max - at && before.charCodeAt(before.length - 1 - tail) === after.charCodeAt(after.length - 1 - tail)) tail += 1
  // Never cut a surrogate pair in half, or an emoji in a string survives as two broken halves.
  if (at > 0 && isHighSurrogate(before.charCodeAt(at - 1))) at -= 1
  if (tail > 0 && isLowSurrogate(before.charCodeAt(before.length - tail))) tail -= 1
  return { at, del: before.length - tail - at, ins: after.slice(at, after.length - tail) }
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff
}

/** Undefined stands for a file that does not exist. */
export function patchOf(path: string, before: string | undefined, after: string | undefined): Patch | null {
  if (before === after) return null
  if (after === undefined) return { path, at: 0, del: before?.length ?? 0, ins: '', gone: 1 }
  if (before === undefined) return { path, at: 0, del: 0, ins: after, born: 1 }
  return { path, ...splice(before, after) }
}

export function patched(text: string | undefined, patch: Patch): string | undefined {
  if (patch.gone) return undefined
  const source = patch.born ? '' : (text ?? '')
  return source.slice(0, patch.at) + patch.ins + source.slice(patch.at + patch.del)
}

function withText(files: Files, path: string, text: string | undefined): Files {
  const next = { ...files }
  if (text === undefined) delete next[path]
  else next[path] = text
  return next
}

/** The files with one patch applied. The input is left alone. */
export function apply(files: Files, patch: Patch): Files {
  return withText(files, patch.path, patched(files[patch.path], patch))
}

/**
 * What a diff leaves in its file when the candidate kept typing while it was
 * on screen. `was` is the file the diff was written against, `now` the file as
 * it stands. Edits elsewhere in the file are kept. Where both touched the same
 * text the diff wins, and `clash` says so, so the page can warn before a yes.
 */
export function land(offer: Patch, was: string | undefined, now: string | undefined): { text: string | undefined; clash: boolean } {
  if (now === was) return { text: patched(was, offer), clash: false }
  const mine = patchOf(offer.path, was, now)
  if (mine && !mine.gone && !mine.born && !offer.gone && !offer.born) {
    const samePoint = mine.at === offer.at && mine.del === 0 && offer.del === 0
    if (mine.at + mine.del <= offer.at && !samePoint) {
      return { text: patched(now, { ...offer, at: offer.at + mine.ins.length - mine.del }), clash: false }
    }
    if (offer.at + offer.del <= mine.at && !samePoint) return { text: patched(now, offer), clash: false }
  }
  return { text: patched(was, offer), clash: Boolean(now?.trim()) || !offer.born }
}

/** The files once a diff is accepted, whatever happened to its file in the meantime. */
export function merge(files: Files, offer: Patch, was: string | undefined): Files {
  return withText(files, offer.path, land(offer, was, files[offer.path]).text)
}

/** Every file that differs, as patches. */
export function patchesBetween(before: Files, after: Files): Patch[] {
  const paths = new Set([...Object.keys(before), ...Object.keys(after)])
  const found: Patch[] = []
  for (const path of paths) {
    const patch = patchOf(path, before[path], after[path])
    if (patch) found.push(patch)
  }
  return found
}

/** The files a round began with: the problem's starter, plus whatever was already changed. */
export function baseFiles(starter: Files, base: Record<string, string | null> | undefined): Files {
  const files = { ...starter }
  for (const [path, text] of Object.entries(base ?? {})) {
    if (text === null) delete files[path]
    else files[path] = text
  }
  return files
}

/**
 * A key for a set of files, so two moments with the same code are graded once.
 * FNV-1a over 53 bits: this guards a cache, not a secret.
 */
export function fingerprint(files: Files): string {
  let low = 0x811c9dc5
  let high = 0x1000193
  const mix = (text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index)
      low = Math.imul(low ^ code, 0x01000193) >>> 0
      high = Math.imul(high ^ (code + index), 0x85ebca6b) >>> 0
    }
  }
  for (const path of Object.keys(files).sort()) {
    mix(path)
    mix('\u0000')
    mix(files[path])
    mix('\u0001')
  }
  return low.toString(36) + '.' + high.toString(36)
}
