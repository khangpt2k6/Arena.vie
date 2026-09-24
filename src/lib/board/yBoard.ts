import * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import { CaptureUpdateAction, reconcileElements } from '@excalidraw/excalidraw'
import type { RemoteExcalidrawElement } from '@excalidraw/excalidraw/data/reconcile'
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type {
  Collaborator,
  ExcalidrawImperativeAPI,
  SocketId,
} from '@excalidraw/excalidraw/types'
import { BOARD_KEY } from './mode'

/**
 * Keeps an Excalidraw scene and a Y.Map of its elements in step.
 *
 * The map lives in the room's own Y.Doc, next to the code, so the board rides
 * everything the code already has: the broadcast provider, the owner's
 * snapshot, and the session log. Nothing on the server knows it exists.
 *
 * Sync is per element, keyed by id, and the element's own `version` decides.
 * That is Excalidraw's collaboration model: every edit bumps the version, a
 * higher version wins, and `reconcileElements` settles a tie and protects
 * whatever the local user is dragging or typing into right now. Deleting is
 * an edit too (`isDeleted` with a bumped version), so the map never needs a
 * delete of its own.
 */

/** Marks transactions this binding made, so it does not apply its own writes back. */
const LOCAL = Symbol('board-local')

/**
 * A drag repaints every frame. Pushing each frame would spend the realtime
 * message budget the whole project shares, so changes are gathered for a
 * short window and written as one transaction. The last position always
 * lands, because the window is trailing.
 */
const PUSH_MS = 80

/** Pointer moves are drawn by the peer anyway, so ten or so a second is plenty. */
const POINTER_MS = 90

type Stored = OrderedExcalidrawElement

export function boardMap(doc: Y.Doc): Y.Map<Stored> {
  return doc.getMap<Stored>(BOARD_KEY)
}

/** What the scene should open with. */
export function storedElements(map: Y.Map<Stored>): Stored[] {
  return [...map.values()]
}

export class BoardBinding {
  private readonly map: Y.Map<Stored>
  private readonly api: ExcalidrawImperativeAPI
  /** The newest version of each element that has been written or read. */
  private readonly seen = new Map<string, number>()
  private readonly outgoing = new Map<string, Stored>()
  private readonly incoming = new Set<string>()
  private pushTimer: ReturnType<typeof setTimeout> | null = null
  private applyFrame = 0
  private stopped = false

  constructor(map: Y.Map<Stored>, api: ExcalidrawImperativeAPI, initial: readonly Stored[]) {
    this.map = map
    this.api = api
    for (const element of initial) this.seen.set(element.id, element.version)
    map.observe(this.onRemote)
    // The scene opened with a copy of the map read at mount. Anything that
    // landed since then is settled once, through the same reconcile.
    for (const key of map.keys()) this.incoming.add(key)
    if (this.incoming.size) this.applyFrame = requestAnimationFrame(this.apply)
  }

  /** Feed every scene change here. Only elements that moved past what is known are sent. */
  local(elements: readonly Stored[]): void {
    if (this.stopped) return
    for (const element of elements) {
      const known = this.seen.get(element.id)
      if (known !== undefined && known >= element.version) continue
      this.seen.set(element.id, element.version)
      this.outgoing.set(element.id, element)
    }
    if (this.outgoing.size && this.pushTimer === null) {
      this.pushTimer = setTimeout(this.push, PUSH_MS)
    }
  }

  destroy(): void {
    this.push()
    this.stopped = true
    if (this.pushTimer) clearTimeout(this.pushTimer)
    if (this.applyFrame) cancelAnimationFrame(this.applyFrame)
    this.map.unobserve(this.onRemote)
  }

  private push = () => {
    this.pushTimer = null
    if (!this.outgoing.size) return
    const batch = [...this.outgoing.values()]
    this.outgoing.clear()
    const doc = this.map.doc
    const write = () => {
      for (const element of batch) this.map.set(element.id, element)
    }
    if (doc) doc.transact(write, LOCAL)
    else write()
  }

  private onRemote = (event: Y.YMapEvent<Stored>) => {
    if (this.stopped || event.transaction.origin === LOCAL) return
    for (const key of event.keysChanged) this.incoming.add(key)
    // Several updates can land inside one frame; the scene is rebuilt once.
    if (!this.applyFrame) this.applyFrame = requestAnimationFrame(this.apply)
  }

  private apply = () => {
    this.applyFrame = 0
    if (this.stopped || !this.incoming.size) return
    const remote: Stored[] = []
    for (const key of this.incoming) {
      const element = this.map.get(key)
      if (element) remote.push(element)
    }
    this.incoming.clear()

    const merged = reconcileElements(
      this.api.getSceneElementsIncludingDeleted(),
      remote as unknown as RemoteExcalidrawElement[],
      this.api.getAppState(),
    )
    // Only a remote element that actually won is marked as known. If the
    // local copy won instead it is newer, and it still has to go out.
    const byId = new Map(merged.map((element) => [element.id, element]))
    for (const element of remote) {
      const kept = byId.get(element.id)
      if (kept && kept.version === element.version && kept.versionNonce === element.versionNonce) {
        this.seen.set(element.id, Math.max(this.seen.get(element.id) ?? 0, element.version))
      }
    }
    this.api.updateScene({ elements: merged, captureUpdate: CaptureUpdateAction.NEVER })
  }
}

interface BoardPointer {
  x: number
  y: number
  tool: 'pointer' | 'laser'
  button: 'up' | 'down'
  selected: string[]
}

interface PeerState {
  user?: { name?: string; colour?: string }
  board?: BoardPointer | null
}

/**
 * Other seats' pointers and selections, through the awareness the editor's
 * carets already use. A seat that is on the code view clears its board field,
 * so its pointer is not left frozen on the canvas.
 */
export class BoardPresence {
  private readonly awareness: Awareness
  private readonly api: ExcalidrawImperativeAPI
  private timer: ReturnType<typeof setTimeout> | null = null
  private next: BoardPointer | null = null
  /** What was last handed to the scene, so an identical roster is not repainted. */
  private painted = ''

  constructor(awareness: Awareness, api: ExcalidrawImperativeAPI) {
    this.awareness = awareness
    this.api = api
    awareness.on('change', this.onChange)
    this.paint()
  }

  pointer(payload: { pointer: { x: number; y: number; tool: 'pointer' | 'laser' }; button: 'up' | 'down' }): void {
    this.next = {
      x: payload.pointer.x,
      y: payload.pointer.y,
      tool: payload.pointer.tool,
      button: payload.button,
      selected: Object.keys(this.api.getAppState().selectedElementIds),
    }
    if (this.timer === null) {
      this.timer = setTimeout(() => {
        this.timer = null
        if (this.next) this.awareness.setLocalStateField('board', this.next)
      }, POINTER_MS)
    }
  }

  /** Called when this seat leaves the board, or unmounts it. */
  leave(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.next = null
    this.awareness.setLocalStateField('board', null)
  }

  destroy(): void {
    this.leave()
    this.awareness.off('change', this.onChange)
  }

  /**
   * Our own pointer goes out about ten times a second while the mouse moves,
   * and each of those is an awareness change here too. Repainting the whole
   * scene for it made the board stutter under the cursor, so only another
   * seat's change is worth a paint.
   */
  private onChange = ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }) => {
    const self = this.awareness.clientID
    if ([...added, ...updated, ...removed].some((client) => client !== self)) this.paint()
  }

  private paint = () => {
    const collaborators = new Map<SocketId, Collaborator>()
    this.awareness.getStates().forEach((raw, clientId) => {
      if (clientId === this.awareness.clientID) return
      const state = raw as PeerState
      const board = state.board
      if (!board) return
      const colour = state.user?.colour ?? '#888888'
      collaborators.set(String(clientId) as SocketId, {
        id: String(clientId),
        username: state.user?.name ?? 'Guest',
        pointer: { x: board.x, y: board.y, tool: board.tool },
        button: board.button,
        selectedElementIds: Object.fromEntries(board.selected.map((id) => [id, true])),
        color: { background: colour, stroke: colour },
      })
    })
    // A peer moving their caret in the code changes awareness without moving
    // anything on the board, so the roster is compared before it is sent.
    const snapshot = JSON.stringify([...collaborators])
    if (snapshot === this.painted) return
    this.painted = snapshot
    this.api.updateScene({ collaborators })
  }
}
