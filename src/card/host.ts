/**
 * The chat around the card.
 *
 * Apps that show MCP Apps talk to what they show in JSON-RPC over postMessage
 * (https://github.com/modelcontextprotocol/ext-apps). The card needs a handful
 * of those messages, which is not worth the 260 KB of the official library in
 * a page that goes out with every pull request. scripts/check_card.ts holds
 * this against the official host side.
 */

export type DisplayMode = 'inline' | 'fullscreen' | 'pip'

/** What the host says about itself. Every part may be missing, and changes come in parts. */
export interface HostContext {
  theme?: 'light' | 'dark'
  styles?: { variables?: Record<string, string | undefined>; css?: { fonts?: string } }
  displayMode?: DisplayMode
  availableDisplayModes?: string[]
  containerDimensions?: { width?: number; maxWidth?: number; height?: number; maxHeight?: number }
  safeAreaInsets?: { top: number; right: number; bottom: number; left: number }
  toolInfo?: { id?: string | number }
  platform?: 'web' | 'desktop' | 'mobile'
  /** What the card asked to be kept, on its way back. */
  viewState?: unknown
}

/** What it lets a card do. */
export interface Allowed {
  serverTools?: object
  openLinks?: object
  updateModelContext?: object
  message?: object
  viewState?: { readOnly?: boolean }
}

export interface ToolResult {
  content?: { type: string; text?: string }[]
  isError?: boolean
  _meta?: Record<string, unknown>
}

interface Listener {
  onContext(context: HostContext): void
  onResult(result: ToolResult): void
  /** The call this card belongs to was stopped. */
  onCancelled(): void
}

interface Message {
  jsonrpc: '2.0'
  id?: string | number
  method?: string
  params?: unknown
  result?: unknown
  error?: { code: number; message: string }
}

interface Asked {
  resolve(result: unknown): void
  reject(error: Error): void
  timer: number
}

const PROTOCOL = '2026-01-26'
/** A person may have to allow what the card asks for, so it waits a while. */
const PATIENCE = 60_000
const METHOD_NOT_FOUND = -32601

export class Host {
  context: HostContext = {}
  allowed: Allowed = {}
  private asked = new Map<number, Asked>()
  private last = 0
  private stopWatching = () => {}

  constructor(private readonly listener: Listener) {}

  /** Shakes hands. From then on results and changes come in through the listener. */
  async connect(patience: number): Promise<void> {
    window.addEventListener('message', this.hear)
    const { hostCapabilities, hostContext } = (await this.ask(
      'ui/initialize',
      { protocolVersion: PROTOCOL, appInfo: { name: 'arena-vie-pull-request', version: '1.0.0' }, appCapabilities: { availableDisplayModes: ['inline', 'fullscreen'] } },
      patience,
    )) as { hostCapabilities?: Allowed; hostContext?: HostContext }
    this.allowed = hostCapabilities ?? {}
    this.change(hostContext ?? {})
    this.tell('ui/notifications/initialized', {})
    this.stopWatching = this.watchSize()
  }

  close(): void {
    window.removeEventListener('message', this.hear)
    this.stopWatching()
    for (const { timer } of this.asked.values()) clearTimeout(timer)
    this.asked.clear()
  }

  callTool(name: string, args: object): Promise<ToolResult> {
    return this.ask('tools/call', { name, arguments: args }) as Promise<ToolResult>
  }

  /** What the model gets to know with the next thing somebody writes. Each call replaces what the last one said. */
  async tellModel(text: string): Promise<void> {
    if (this.allowed.updateModelContext) await this.ask('ui/update-model-context', { content: [{ type: 'text', text }] })
  }

  /** Writes to the chat as the person. The host asks them first. False when it did not take it. */
  async say(text: string): Promise<boolean> {
    const { isError } = (await this.ask('ui/message', { role: 'user', content: [{ type: 'text', text }] })) as { isError?: boolean }
    return !isError
  }

  /** Has the host keep something for the next time this card is on a screen. */
  async keep(state: object): Promise<void> {
    if (this.allowed.viewState && !this.allowed.viewState.readOnly) await this.ask('ui/set-view-state', { state })
  }

  async open(url: string): Promise<void> {
    await this.ask('ui/open-link', { url })
  }

  /** Has to be called right inside a click. False when the host left the card where it was. */
  async show(mode: DisplayMode): Promise<boolean> {
    const { mode: now } = (await this.ask('ui/request-display-mode', { mode })) as { mode?: DisplayMode }
    if (now) this.change({ displayMode: now })
    return now === mode
  }

  private change(part: HostContext): void {
    this.context = { ...this.context, ...part }
    this.listener.onContext(this.context)
  }

  private post(message: Omit<Message, 'jsonrpc'>): void {
    // Where the host lives is not known in here, and nothing the card says is a secret.
    window.parent.postMessage({ jsonrpc: '2.0', ...message }, '*')
  }

  private tell(method: string, params: object): void {
    this.post({ method, params })
  }

  private ask(method: string, params: object, patience = PATIENCE): Promise<unknown> {
    const id = (this.last += 1)
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.asked.delete(id)
        reject(new Error(`No answer to ${method}`))
      }, patience)
      this.asked.set(id, { resolve, reject, timer })
      this.post({ id, method, params })
    })
  }

  private hear = ({ source, data }: MessageEvent): void => {
    if (source !== window.parent || data?.jsonrpc !== '2.0') return
    const { id, method, params, result, error } = data as Message
    if (method === undefined) {
      const asked = this.asked.get(id as number)
      if (!asked) return
      this.asked.delete(id as number)
      clearTimeout(asked.timer)
      if (error) asked.reject(new Error(error.message))
      else asked.resolve(result ?? {})
    } else if (id !== undefined) {
      // The two questions a host has for a card: whether it is alive, and whether it is ready to go.
      if (method === 'ping' || method === 'ui/resource-teardown') this.post({ id, result: {} })
      else this.post({ id, error: { code: METHOD_NOT_FOUND, message: `The card has no ${method}` } })
    } else if (method === 'ui/notifications/tool-result') this.listener.onResult((params ?? {}) as ToolResult)
    else if (method === 'ui/notifications/tool-cancelled') this.listener.onCancelled()
    else if (method === 'ui/notifications/host-context-changed') this.change((params ?? {}) as HostContext)
  }

  /** Tells the host how tall the card is, whenever that changes. */
  private watchSize(): () => void {
    let width = 0
    let height = 0
    let frame = 0
    const page = document.documentElement
    const measure = () => {
      frame = 0
      // The page is as tall as its frame at least. Only this way does it show when the card has got shorter.
      const { height: before } = page.style
      page.style.height = 'max-content'
      const tall = Math.ceil(page.getBoundingClientRect().height)
      page.style.height = before
      const wide = Math.ceil(window.innerWidth)
      if (wide === width && tall === height) return
      width = wide
      height = tall
      this.tell('ui/notifications/size-changed', { width, height })
    }
    const watcher = new ResizeObserver(() => {
      frame ||= requestAnimationFrame(measure)
    })
    watcher.observe(page)
    watcher.observe(document.body)
    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
    }
  }
}
