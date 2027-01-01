// Opens the packaged app and plays the start of a round in it: an agent joins
// from the terminal and the tests run, with everything outside out of reach.
//
//   npm run pack && node desktop/smoke.mjs
import { spawn } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const RELEASE = join(dirname(fileURLToPath(import.meta.url)), 'release')
const PORT = 9377
const WINDOWS = process.platform === 'win32'

async function packaged() {
  const folders = await readdir(RELEASE)
  if (WINDOWS) return join(RELEASE, 'win-unpacked', 'Arena.vie.exe')
  if (process.platform === 'linux') return join(RELEASE, 'linux-unpacked', 'arena-vie-desktop')
  const own = folders.find((name) => name === (process.arch === 'arm64' ? 'mac-arm64' : 'mac'))
  return join(RELEASE, own ?? 'mac', 'Arena.vie.app', 'Contents', 'MacOS', 'Arena.vie')
}

/** Stands in for Claude Code: takes the same flags, joins the round over MCP and asks for its files. No model. */
const AGENT = `
import { readFileSync } from 'node:fs'
const args = process.argv.slice(2)
if (args[0] === '--version') { console.log('0.0.1'); process.exit(0) }
const { url } = JSON.parse(readFileSync(args[args.indexOf('--mcp-config') + 1], 'utf-8')).mcpServers.arena
const code = args[0].match(/[A-Z0-9]{5}-[A-Z0-9]{5}/)[0]
let id = 0
for (const name of ['join_round', 'list_files']) {
  const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name, arguments: { code } } }) })
  console.log(name, response.status, (await response.text()).length)
}
console.log('stand-in is ready')
setInterval(() => {}, 1000)
`

const temp = await mkdtemp(join(tmpdir(), 'arena-smoke-'))
const bin = join(temp, 'bin')
await mkdir(bin)
await writeFile(join(bin, 'agent.mjs'), AGENT)
const command = join(bin, WINDOWS ? 'claude.cmd' : 'claude')
await writeFile(command, WINDOWS ? `@echo off\r\n"${process.execPath}" "%~dp0agent.mjs" %*\r\n` : `#!/bin/sh\nexec "${process.execPath}" "${join(bin, 'agent.mjs')}" "$@"\n`)
await chmod(command, 0o755)

const app = spawn(
  await packaged(),
  // A proxy nobody runs: whatever needs the internet fails at once. CI machines on Linux have no sandbox for Chromium.
  [`--remote-debugging-port=${PORT}`, `--user-data-dir=${join(temp, 'data')}`, '--proxy-server=http://127.0.0.1:9', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])],
  { env: { ...process.env, PATH: bin + delimiter + process.env.PATH, SHELL: '/bin/false' }, stdio: ['ignore', 'inherit', 'inherit'] },
)
let gone = null
app.on('exit', (code) => (gone = code ?? 'a signal'))

/** Asks until there is an answer, or gives up with what it was waiting for. */
async function until(what, ask, seconds = 40) {
  const started = Date.now()
  while (Date.now() - started < seconds * 1000) {
    if (gone !== null) throw new Error(`The app ended with ${gone} while waiting for: ${what}`)
    const answer = await ask().catch(() => null)
    if (answer) {
      console.log(`ok   ${what}, ${((Date.now() - started) / 1000).toFixed(1)} s`)
      return answer
    }
    await wait(250)
  }
  throw new Error(`Nothing after ${seconds} s: ${what}`)
}

let page
let asked = 0
const answers = new Map()
const evaluate = (expression) =>
  new Promise((resolve, reject) => {
    const id = (asked += 1)
    answers.set(id, ({ result, error }) => (error || result.exceptionDetails ? reject(new Error(JSON.stringify(error ?? result.exceptionDetails))) : resolve(result.result.value)))
    page.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }))
  })
const press = (words) => evaluate(`(() => { const it = [...document.querySelectorAll('button')].find((one) => one.textContent.trim().startsWith(${JSON.stringify(words)}) && !one.disabled); it?.click(); return Boolean(it) })()`)
const shows = (pattern) => evaluate(`${pattern}.test(document.body.innerText)`)

let failed = null
try {
  const target = await until('a window', async () => (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(({ type, url }) => type === 'page' && url.startsWith('app://arena')))
  page = new WebSocket(target.webSocketDebuggerUrl)
  page.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    answers.get(message.id)?.(message)
    answers.delete(message.id)
  }
  await new Promise((resolve, reject) => ((page.onopen = resolve), (page.onerror = reject)))
  await until('the problems', () => shows(/Ride Fares/))
  await evaluate("location.assign('/problem/ai-ride-fares?agent=own')").catch(() => {})
  await until('the agent on this computer', () => press('Start Claude Code'))
  await until('the agent in the round', () => shows(/Claude Code joined the round/))
  await until('its terminal', () => evaluate("document.querySelector('.xterm-rows')?.innerText.includes('stand-in is ready')"))
  await until('the test button', () => press('Run tests'))
  await until('a test result without a connection', () => shows(/\d+ failed|\d+ passed/), 90)
} catch (error) {
  failed = error
  if (page) console.error(await evaluate('document.body.innerText.slice(0, 1500)').catch(() => ''), '\n', await evaluate("document.querySelector('.xterm-rows')?.innerText ?? 'no terminal'").catch(() => ''))
}
page?.close()
app.kill()
await wait(1500)
await rm(temp, { recursive: true, force: true }).catch(() => {})
if (failed) console.error(`FAIL ${failed.message}`)
process.exit(failed ? 1 : 0)
