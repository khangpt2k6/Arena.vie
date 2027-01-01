/**
 * Arena.vie as an app: the same site from its own files, with two things a
 * browser tab cannot do. It starts the coding agent you already have in a
 * terminal next to the round, and it reaches models on this computer without
 * any setting in them.
 */
import { join } from 'node:path'
import { BrowserWindow, Menu, app, dialog, ipcMain, protocol, session, shell } from 'electron'
import type { IpcMainEvent, IpcMainInvokeEvent, MenuItemConstructorOptions } from 'electron'
import { codeOf } from '../../src/lib/agent/wire'
import { findAgents, nameOf, resizeTo, startAgent, stopAgent, stopAll, typeInto } from './agents'
import { CHANNEL } from './bridge'
import type { AgentKey } from './bridge'
import { localArena } from './relay'
import type { LocalArena } from './relay'
import { ORIGIN, serve } from './site'

/** The security policy of the website, written in by build.mjs. */
declare const POLICY: string
/** Links that open the app: arena-vie://... */
const LINK = 'arena-vie'
const SIGN_IN = /^https:\/\/[a-z0-9]+\.supabase\.co\/auth\/v1\/authorize\?/
const START = `${ORIGIN}/problems`

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }])

let window: BrowserWindow | null = null
let arena: LocalArena | null = null
/** A link waits here until the page says it can take one. */
let held: string | null = null
let listening = false
/** The agent that was started last, for the ones that never say who they are. */
let playing: string | null = null

const tell = (channel: string, ...values: unknown[]) => {
  if (window && !window.isDestroyed()) window.webContents.send(channel, ...values)
}

/** Only the app's own page may ask for anything here, and no frame inside it. */
const trusted = (event: IpcMainEvent | IpcMainInvokeEvent) => event.senderFrame !== null && event.senderFrame === window?.webContents.mainFrame && event.senderFrame.url.startsWith(`${ORIGIN}/`)
const on = (channel: string, heard: (...values: never[]) => void) => ipcMain.on(channel, (event, ...values) => trusted(event) && heard(...(values as never[])))
const handle = (channel: string, answer: (...values: never[]) => unknown) =>
  ipcMain.handle(channel, (event, ...values) => {
    if (!trusted(event)) throw new Error('Not from here.')
    return answer(...(values as never[]))
  })

const side = (value: unknown, usual: number) => (typeof value === 'number' && Number.isInteger(value) && value >= 2 && value <= 500 ? value : usual)
const sizeOf = (size: { cols?: unknown; rows?: unknown } | null) => ({ cols: side(size?.cols, 80), rows: side(size?.rows, 24) })

function listen(): void {
  handle(CHANNEL.agents, findAgents)
  handle(CHANNEL.start, async (agent: AgentKey, typed: string, size: null) => {
    const code = codeOf(String(typed))
    if (!code || (agent !== 'claude' && agent !== 'codex')) throw new Error('Nothing to start.')
    arena ??= await localArena((call) => tell(CHANNEL.call, call), () => playing)
    playing = nameOf(agent)
    return startAgent(agent, {
      url: arena.url,
      code,
      // An empty folder of its own: the round is not on the disk, and nothing else should be in reach.
      folder: join(app.getPath('userData'), 'round'),
      size: sizeOf(size),
      onOutput: (id, data) => tell(CHANNEL.output, id, data),
      onExit: (id, ended) => tell(CHANNEL.exit, id, ended),
    })
  })
  on(CHANNEL.write, (id: number, data: string) => typeInto(id, String(data)))
  on(CHANNEL.resize, (id: number, size: null) => resizeTo(id, sizeOf(size)))
  on(CHANNEL.stop, (id: number) => stopAgent(id))
  on(CHANNEL.seen, (id: string) => arena?.seen(id))
  on(CHANNEL.answer, (id: string, text: string) => arena?.answer(id, String(text)))
  on(CHANNEL.signIn, (url: string) => {
    if (SIGN_IN.test(String(url))) void shell.openExternal(url)
  })
  on(CHANNEL.listening, () => {
    listening = true
    if (held) tell(CHANNEL.link, held)
    held = null
  })
}

/** Anything that is not the app itself opens in the browser. */
function outside(url: string): void {
  if (/^(https:|mailto:|cursor:|vscode:)/.test(url)) void shell.openExternal(url)
}

function open(): void {
  window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 720,
    minHeight: 560,
    show: false,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      // The round waits for an answer while its owner is in another window.
      backgroundThrottling: false,
      additionalArguments: [`--arena-version=${app.getVersion()}`],
    },
  })
  const page = window.webContents
  page.setWindowOpenHandler(({ url }) => {
    outside(url)
    return { action: 'deny' }
  })
  page.on('will-navigate', (event) => {
    if (event.url.startsWith(`${ORIGIN}/`)) return
    event.preventDefault()
    outside(event.url)
  })
  // A page that starts over knows nothing of the terminals of the last one.
  page.on('did-start-navigation', (details) => {
    if (!details.isMainFrame || details.isSameDocument) return
    listening = false
    stopAll()
  })
  // A page with unsaved work says no to being closed, and without this nothing would happen.
  page.on('will-prevent-unload', (event) => {
    if (!window) return
    const choice = dialog.showMessageBoxSync(window, { type: 'question', message: 'Leave this page?', detail: 'What you did here may not be saved.', buttons: ['Leave', 'Stay'], defaultId: 1, cancelId: 1, noLink: true })
    if (choice === 0) event.preventDefault()
  })
  window.once('ready-to-show', () => window?.show())
  window.on('closed', () => {
    window = null
    stopAll()
  })
  void window.loadURL(START)
}

function follow(link: string | undefined): void {
  if (!link?.startsWith(`${LINK}://`)) return
  if (window && listening) tell(CHANNEL.link, link)
  else held = link
  if (window?.isMinimized()) window.restore()
  window?.focus()
  if (!window && app.isReady()) open()
}

function menu(): Menu {
  const mac = process.platform === 'darwin'
  const template: MenuItemConstructorOptions[] = [
    ...(mac ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'File',
      submenu: [{ label: 'Problems', accelerator: 'CmdOrCtrl+Shift+P', click: () => void window?.loadURL(START) }, { type: 'separator' }, { role: mac ? 'close' : 'quit' }],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }],
    },
    { role: 'windowMenu' },
  ]
  return Menu.buildFromTemplate(template)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  // A copy run from the source, or one with a data folder of its own, must not take the links of the installed one.
  if (app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) app.setAsDefaultProtocolClient(LINK)
  app.on('second-instance', (_event, line) => {
    const link = line.find((entry) => entry.startsWith(`${LINK}://`))
    if (link) return follow(link)
    if (window?.isMinimized()) window.restore()
    window?.focus()
  })
  app.on('open-url', (event, url) => {
    event.preventDefault()
    follow(url)
  })
  app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit())
  app.on('activate', () => window ?? open())
  app.on('will-quit', () => {
    stopAll()
    arena?.close()
  })

  void app.whenReady().then(() => {
    protocol.handle('app', serve(join(__dirname, 'site'), POLICY))
    // Interview rooms use the camera and the microphone, and the editor the clipboard.
    const allowed = new Set(['media', 'clipboard-sanitized-write', 'fullscreen', 'pointerLock', 'screen-wake-lock'])
    const ours = (url: string | undefined) => url?.startsWith(ORIGIN) === true
    session.defaultSession.setPermissionRequestHandler((_page, permission, done, details) => done(allowed.has(permission) && ours(details.requestingUrl)))
    session.defaultSession.setPermissionCheckHandler((_page, permission, origin) => allowed.has(permission) && ours(origin))
    Menu.setApplicationMenu(menu())
    listen()
    held = process.argv.find((entry) => entry.startsWith(`${LINK}://`)) ?? held
    open()
  })
}
