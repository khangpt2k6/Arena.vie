// Pulls the screencast of one page over its own DevTools connection and writes
// every frame to disk. scripts/screencast.py starts it.
//
//   node scripts/screencast.mjs <port> <page id> <out dir> <max width> <max height>
//
// A separate process on purpose: a frame is a few hundred kilobytes of base64,
// and sent down the pipe Playwright drives the page through, that flood makes
// every click and keystroke wait its turn.
//
// Prints "ready" once it is on. A line on stdin stops it: it then writes
// frames.json ([[epoch seconds, file], ...]) and exits.
import { mkdirSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [port, pageId, outDir, maxWidth, maxHeight] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })

const socket = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${pageId}`)
const frames = []
const writes = []
let nextId = 1
let stopping = false

const send = (method, params = {}) => socket.send(JSON.stringify({ id: nextId++, method, params }))

socket.addEventListener('open', () => {
  send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: Number(maxWidth),
    maxHeight: Number(maxHeight),
    everyNthFrame: 1,
  })
  console.log('ready')
})

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data)
  if (message.method !== 'Page.screencastFrame') return
  const { data, metadata, sessionId } = message.params
  send('Page.screencastFrameAck', { sessionId })
  if (stopping) return
  const name = `${String(frames.length + 1).padStart(6, '0')}.jpg`
  frames.push([metadata.timestamp, name])
  writes.push(writeFile(join(outDir, name), Buffer.from(data, 'base64')))
})

process.stdin.once('data', async () => {
  stopping = true
  send('Page.stopScreencast')
  await Promise.all(writes)
  writeFileSync(join(outDir, 'frames.json'), JSON.stringify(frames))
  socket.close()
  process.exit(0)
})
