/**
 * Parses the Python reprs recorded in a trace.
 *
 * `scripts/record_calls.py` writes call arguments and return values as
 * `repr()` output, so a visual receives `"'a'"` rather than `"a"` and `"['a',
 * 'b']"` rather than an array. This turns those back into JavaScript values.
 *
 * Deliberately small: it handles the literal shapes the traces actually
 * contain, and throws on anything else rather than guessing.
 */

export type Repr = string | number | boolean | null | Repr[] | { [key: string]: Repr }

class Cursor {
  constructor(
    readonly text: string,
    public at = 0,
  ) {}

  skipSpace(): void {
    while (this.at < this.text.length && /\s/.test(this.text[this.at])) this.at += 1
  }

  peek(): string {
    return this.text[this.at] ?? ''
  }

  take(expected: string): void {
    if (this.text[this.at] !== expected) {
      throw new Error(`expected ${expected} at ${this.at} in ${this.text}`)
    }
    this.at += 1
  }
}

function parseString(cursor: Cursor): string {
  const quote = cursor.peek()
  cursor.take(quote)
  let value = ''

  while (cursor.at < cursor.text.length) {
    const character = cursor.text[cursor.at]
    if (character === '\\') {
      const next = cursor.text[cursor.at + 1]
      value += next === 'n' ? '\n' : next === 't' ? '\t' : next
      cursor.at += 2
      continue
    }
    if (character === quote) {
      cursor.at += 1
      return value
    }
    value += character
    cursor.at += 1
  }

  throw new Error(`unterminated string in ${cursor.text}`)
}

function parseSequence(cursor: Cursor, close: string): Repr[] {
  cursor.at += 1
  const items: Repr[] = []
  cursor.skipSpace()

  if (cursor.peek() === close) {
    cursor.at += 1
    return items
  }

  for (;;) {
    items.push(parseValue(cursor))
    cursor.skipSpace()
    if (cursor.peek() === ',') {
      cursor.at += 1
      cursor.skipSpace()
      // A one element tuple is written `(1,)`, so the close may follow a comma.
      if (cursor.peek() === close) {
        cursor.at += 1
        return items
      }
      continue
    }
    cursor.take(close)
    return items
  }
}

function parseDict(cursor: Cursor): { [key: string]: Repr } {
  cursor.take('{')
  const record: { [key: string]: Repr } = {}
  cursor.skipSpace()

  if (cursor.peek() === '}') {
    cursor.at += 1
    return record
  }

  for (;;) {
    const key = parseValue(cursor)
    cursor.skipSpace()
    cursor.take(':')
    cursor.skipSpace()
    record[String(key)] = parseValue(cursor)
    cursor.skipSpace()
    if (cursor.peek() === ',') {
      cursor.at += 1
      cursor.skipSpace()
      continue
    }
    cursor.take('}')
    return record
  }
}

function parseValue(cursor: Cursor): Repr {
  cursor.skipSpace()
  const character = cursor.peek()

  if (character === "'" || character === '"') return parseString(cursor)
  if (character === '[') return parseSequence(cursor, ']')
  if (character === '(') return parseSequence(cursor, ')')
  if (character === '{') return parseDict(cursor)

  const word = /^(None|True|False|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(
    cursor.text.slice(cursor.at),
  )
  if (!word) throw new Error(`cannot parse ${cursor.text.slice(cursor.at)}`)
  cursor.at += word[0].length

  if (word[0] === 'None') return null
  if (word[0] === 'True') return true
  if (word[0] === 'False') return false
  return Number(word[0])
}

export function parseRepr(text: string): Repr {
  const cursor = new Cursor(text)
  const value = parseValue(cursor)
  cursor.skipSpace()
  if (cursor.at !== text.length) throw new Error(`trailing input in ${text}`)
  return value
}

/* Narrowing helpers, so adapters read as data access rather than casts. */

export function asText(text: string): string {
  const value = parseRepr(text)
  if (typeof value !== 'string') throw new Error(`${text} is not a string`)
  return value
}

export function asNumber(text: string): number {
  const value = parseRepr(text)
  if (typeof value !== 'number') throw new Error(`${text} is not a number`)
  return value
}

export function asList(text: string): Repr[] {
  const value = parseRepr(text)
  if (!Array.isArray(value)) throw new Error(`${text} is not a list`)
  return value
}

export function asTextList(text: string): string[] {
  return asList(text).map((item) => {
    if (typeof item !== 'string') throw new Error(`${text} holds a non string`)
    return item
  })
}
