/**
 * The JavaScript judge, shared by the browser worker and the Node scripts
 * that generate and verify expected outputs, so both print values the same
 * way and a case cannot pass in one and fail in the other.
 *
 * The submission and the problem's runner are joined into one async function
 * body, so every class, function and const the solver declares is in scope
 * for the runner, the same way the Python harness execs both into one
 * namespace. `emit` is the judged channel; `console.log` is debug output and
 * is never compared, unless the problem has no runner (`io`), where the
 * program's own prints are the answer.
 */

export interface JsRunOutput {
  ok: boolean
  stdout: string
  debug: string
  stderr: string
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
  ...args: string[]
) => (...values: unknown[]) => Promise<unknown>

/** How a value prints: strings bare, everything else close to Node's console. */
export function show(value: unknown, seen = new WeakSet<object>()): string {
  if (typeof value === 'string') return value
  if (value === undefined) return 'undefined'
  if (value === null) return 'null'
  if (typeof value === 'function') return `[Function: ${value.name || 'anonymous'}]`
  if (typeof value === 'bigint') return `${value}n`
  if (typeof value !== 'object') return String(value)
  if (seen.has(value)) return '[Circular]'
  seen.add(value)
  const inner = (item: unknown) => (typeof item === 'string' ? JSON.stringify(item) : show(item, seen))
  if (Array.isArray(value)) return `[${value.map(inner).join(', ')}]`
  if (value instanceof Map) {
    return `Map(${value.size}) {${[...value].map(([k, v]) => `${inner(k)} => ${inner(v)}`).join(', ')}}`
  }
  if (value instanceof Set) return `Set(${value.size}) {${[...value].map(inner).join(', ')}}`
  if (value instanceof Error) return `${value.name}: ${value.message}`
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length === 0) return '{}'
  return `{ ${entries.map(([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${inner(v)}`).join(', ')} }`
}

export function line(args: unknown[]): string {
  return args.map((arg) => show(arg)).join(' ')
}

/**
 * Where the solver's code ends inside the joined body, so a stack trace can be
 * told apart: a frame past this line is the runner, not the submission.
 */
function cleanStack(error: unknown, userLines: number): string {
  if (!(error instanceof Error)) return `Uncaught ${show(error)}`
  const frames = (error.stack ?? '').split('\n').slice(1)
  const where: string[] = []
  let stub = ''
  for (const frame of frames) {
    // Chrome: "at eval (eval at ..., <anonymous>:12:5)"; Firefox: "@...:12:5".
    const match = frame.match(/<anonymous>:(\d+):(\d+)\)?\s*$/) ?? frame.match(/Function:(\d+):(\d+)\s*$/)
    if (!match) continue
    // The Function constructor adds two header lines before the body.
    const at = Number(match[1]) - 2
    if (at >= 1 && at <= userLines) {
      where.push(`    at your code, line ${at}`)
      // Chrome and Node: "at expand (eval ..."; Firefox: "expand@...".
      const name = frame.match(/^\s*at (?:async )?(?:new )?([\w$.]+) \(/)?.[1] ?? frame.match(/^([\w$.]+)@/)?.[1]
      if (!stub && name && name !== 'eval' && name !== 'anonymous') stub = name
    } else if (at > userLines) where.push('    at the test runner')
  }
  // A starter stub still in place is not a bug in the solver's code, it is
  // code they have not written yet. Say that instead of showing a crash.
  if (/^not implemented\b/i.test(error.message)) {
    const what = stub ? `${stub} is still the starter stub` : 'A starter stub is still in place'
    return `Not implemented: ${what}. Replace the throw with your code.`
  }
  const head = `${error.name}: ${error.message}`
  return [head, ...where.filter((frame, index) => where.indexOf(frame) === index).slice(0, 6)].join('\n')
}


export async function runJavaScript(message: {
  userCode: string
  runnerCode?: string
  input: string
  io?: boolean
}): Promise<JsRunOutput> {
  const io = Boolean(message.io)
  const judged: string[] = []
  const debug: string[] = []

  const fakeConsole = {
    log: (...args: unknown[]) => (io ? judged : debug).push(line(args)),
    info: (...args: unknown[]) => (io ? judged : debug).push(line(args)),
    warn: (...args: unknown[]) => debug.push(line(args)),
    error: (...args: unknown[]) => debug.push(line(args)),
    debug: (...args: unknown[]) => debug.push(line(args)),
    table: (...args: unknown[]) => debug.push(line(args)),
  }
  const emit = (...args: unknown[]) => judged.push(line(args))

  const input = message.input
  const inputLines = input.split(/\r?\n/)
  let cursor = 0
  const readline = () => (cursor < inputLines.length ? inputLines[cursor++] : undefined)

  const userCode = message.userCode.replace(/\r\n/g, '\n')
  const userLines = userCode.split('\n').length
  const body = io ? userCode : `${userCode}\n;\n${(message.runnerCode ?? '').replace(/\r\n/g, '\n')}`

  let ok = true
  let stderr = ''
  try {
    const fn = new AsyncFunction('TEST_INPUT', 'INPUT', 'emit', 'console', 'readline', body)
    await fn(input, input, emit, fakeConsole, readline)
    // Let promise chains and zero delay timers the solver started settle, so
    // `setTimeout(() => console.log(...), 0)` behaves the way it does in Node.
    await new Promise((resolve) => setTimeout(resolve, 0))
  } catch (error) {
    ok = false
    stderr = cleanStack(error, userLines)
  }

  return {
    ok,
    stdout: judged.length ? `${judged.join('\n')}\n` : '',
    debug: debug.length ? `${debug.join('\n')}\n` : '',
    stderr,
  }
}
