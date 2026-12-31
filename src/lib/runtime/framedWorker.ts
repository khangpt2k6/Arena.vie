/**
 * A worker for code that somebody else wrote.
 *
 * An ordinary worker shares the site's origin: Python in it can reach the
 * browser's own functions, and through them the site's storage and network.
 * This one runs inside a sandboxed frame instead (public/sandbox.html), which
 * has an origin of its own and may only talk to the Python download. From the
 * outside it is used like any other worker.
 */
export class FramedWorker extends EventTarget {
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  private readonly frame = document.createElement('iframe')
  private readonly port: MessagePort

  /** `url` is a worker built as one file with no imports of its own. The frame may not load it, so it is handed the text. */
  constructor(url: string) {
    super()
    const { port1, port2 } = new MessageChannel()
    this.port = port1
    port1.onmessage = ({ data }) => {
      if (data?.type === 'crash') return this.fail(String(data.message))
      const event = new MessageEvent('message', { data })
      this.onmessage?.(event)
      this.dispatchEvent(event)
    }
    const source = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`The runtime did not load (${response.status})`)
      return response.text()
    })
    source.catch((error: unknown) => this.fail(error instanceof Error ? error.message : String(error)))
    this.frame.addEventListener(
      'load',
      () => {
        // A frame without an origin can only be addressed as '*'. All it is sent is the site's own public script.
        void source.then((text) => this.frame.contentWindow?.postMessage(text, '*', [port2])).catch(() => {})
      },
      { once: true },
    )
    this.frame.sandbox.add('allow-scripts')
    this.frame.hidden = true
    this.frame.title = 'Python sandbox'
    this.frame.src = `${import.meta.env.BASE_URL}sandbox.html`
    document.body.append(this.frame)
  }

  /** Anything sent before the frame is up waits in the port. */
  postMessage(message: unknown): void {
    this.port.postMessage(message)
  }

  terminate(): void {
    this.port.close()
    this.frame.remove()
  }

  private fail(message: string): void {
    this.onerror?.(new ErrorEvent('error', { message }))
  }
}
