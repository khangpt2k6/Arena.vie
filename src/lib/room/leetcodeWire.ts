import * as Y from 'yjs'

/**
 * The two pure pieces of the client side of an import, kept apart from the
 * runtime and Supabase imports so a tsx script can test them.
 */

/** Newline delimited JSON, fed network chunks that split lines anywhere. */
export function ndjsonReader<T>(): { push(chunk: string): T[]; end(): T[] } {
  let buffer = ''
  const parse = (lines: string[]) => lines.filter((line) => line.trim()).map((line) => JSON.parse(line) as T)
  return {
    push(chunk) {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      return parse(lines)
    },
    end() {
      const rest = buffer
      buffer = ''
      return parse([rest])
    },
  }
}

/**
 * A room document that already holds the starter, spelled the way
 * `rooms.doc_state` stores it. The room loads doc_state on open, so the
 * candidate walks into the LeetCode signature instead of a blank file.
 */
export function seedDocHex(starter: string): string {
  const doc = new Y.Doc()
  doc.getText('code').insert(0, starter)
  const bytes = Y.encodeStateAsUpdate(doc)
  doc.destroy()
  let hex = '\\x'
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return hex
}
