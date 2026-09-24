import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import {
  CaptureUpdateAction,
  Excalidraw,
  MainMenu,
  ROUNDNESS,
  WelcomeScreen,
  convertToExcalidrawElements,
  newElementWith,
} from '@excalidraw/excalidraw'
import type { ExcalidrawElementSkeleton } from '@excalidraw/excalidraw/data/transform'
import type { FileId, OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type {
  AppState,
  BinaryFileData,
  DataURL,
  ExcalidrawImperativeAPI,
} from '@excalidraw/excalidraw/types'
import '@excalidraw/excalidraw/index.css'
import { BoardBinding, BoardPresence, boardMap, storedElements } from '../../lib/board/yBoard'
import { KIND_LABEL, PARTS, partFileId, partFiles, partForText } from '../../lib/board/techKit'
import type { Part } from '../../lib/board/techKit'
import { Picker } from '../ui/Picker'
import type { PickerGroup } from '../ui/Picker'
import { useResolvedTheme } from '../../hooks/useTheme'

/**
 * Where Excalidraw fetches its canvas fonts. Left alone it falls back to the
 * esm.sh CDN, which would make every interview depend on a third party being
 * up. The Latin families are copied into public/excalidraw/fonts from
 * node_modules/@excalidraw/excalidraw/dist/prod/fonts (recopy on an upgrade,
 * the file names carry a hash). Only the CJK family, 13 MB, is left to the
 * fallback, and it is only fetched when somebody types CJK text.
 */
;(window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH =
  `${import.meta.env.BASE_URL}excalidraw/`

/**
 * The families a board draws text in. A remote element is handed to the
 * scene without Excalidraw loading its font, and a label painted before its
 * font arrives keeps the fallback face until it next changes. Loading these
 * before the first remote element is applied closes that gap.
 */
const TEXT_FAMILIES = ['Excalifont', 'Nunito', 'Comic Shanns', 'Liberation Sans', 'Lilita One', 'Virgil', 'Cascadia']

function loadTextFonts(): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve()
  const load = TEXT_FAMILIES.map((family) => document.fonts.load(`20px "${family}"`).catch(() => []))
  // Never hold the board hostage to a slow font: sync starts regardless.
  return Promise.race([Promise.all(load), new Promise((resolve) => setTimeout(resolve, 2500))])
}

interface Props {
  doc: Y.Doc
  awareness: Awareness
  /** False while the room is on the code view. The board stays mounted but stops sharing a pointer. */
  active: boolean
  /** Clearing wipes the board for every seat, so only the interviewer gets it. */
  canClear: boolean
  /**
   * The room's own strip above the board. The component menu is drawn there
   * rather than in Excalidraw's top bar, which has no room for it at the
   * width the board gets between the statement and the call.
   */
  toolbar: HTMLElement | null
}

const KIT_FILES: BinaryFileData[] = partFiles().map(({ id, dataURL }) => ({
  id: id as FileId,
  dataURL: dataURL as DataURL,
  mimeType: 'image/svg+xml',
  created: 0,
}))
const KIT_IDS = new Set(KIT_FILES.map((file) => file.id as string))
const FILES_BY_ID = Object.fromEntries(KIT_FILES.map((file) => [file.id, file]))

const BOX_H = 64
const ICON = 34
const PAD = 14

/**
 * A part as the three elements it is drawn with: a box, its picture and its
 * name, grouped so they move as one. Built through Excalidraw's own skeleton
 * API, so the result is an ordinary drawing everybody can restyle or break
 * apart afterwards.
 */
function partElements(part: Part, cx: number, cy: number): { elements: OrderedExcalidrawElement[]; group: string } {
  const width = PAD + ICON + 12 + Math.ceil(part.label.length * 11) + 18
  const x = Math.round(cx - width / 2)
  const y = Math.round(cy - BOX_H / 2)
  const group = `part-${Math.random().toString(36).slice(2, 10)}`
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: 'rectangle',
      x,
      y,
      width,
      height: BOX_H,
      roundness: { type: ROUNDNESS.ADAPTIVE_RADIUS },
      groupIds: [group],
    },
    {
      type: 'image',
      x: x + PAD,
      y: y + (BOX_H - ICON) / 2,
      width: ICON,
      height: ICON,
      fileId: partFileId(part) as FileId,
      status: 'saved',
      groupIds: [group],
    },
    {
      type: 'text',
      x: x + PAD + ICON + 12,
      y: y + BOX_H / 2 - 12.5,
      text: part.label,
      fontSize: 20,
      groupIds: [group],
    },
  ]
  return { elements: convertToExcalidrawElements(skeleton), group }
}

function selectionOf(
  elements: OrderedExcalidrawElement[],
  group: string,
): Pick<AppState, 'selectedElementIds' | 'selectedGroupIds'> {
  return {
    selectedElementIds: Object.fromEntries(elements.map((element) => [element.id, true as const])),
    selectedGroupIds: { [group]: true },
  }
}

/** An image nobody else could see: a pasted or dropped file, rather than one of the kit's pictures. */
function isForeignImage(element: OrderedExcalidrawElement): boolean {
  return element.type === 'image' && !element.isDeleted && !KIT_IDS.has(String(element.fileId))
}

/**
 * The system design board: Excalidraw, synced through the room's Y.Doc.
 *
 * Typing a part's name into a free text box and leaving it (Escape or a click
 * elsewhere) turns the text into the part, and one undo turns it back. Text
 * typed inside a box stays text: that is somebody labelling a shape, not
 * asking for one.
 */
export default function Board({ doc, awareness, active, canClear, toolbar }: Props) {
  const theme = useResolvedTheme()
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null)
  const binding = useRef<BoardBinding | null>(null)
  const presence = useRef<BoardPresence | null>(null)
  const editing = useRef<string | null>(null)
  const inserted = useRef(0)

  const map = useMemo(() => boardMap(doc), [doc])
  // Read once. After mount the binding owns the scene.
  const initial = useMemo(() => storedElements(map), [map])

  useEffect(() => {
    if (!api) return
    api.addFiles(KIT_FILES)
    let sync: BoardBinding | null = null
    let people: BoardPresence | null = null
    let cancelled = false
    void loadTextFonts().then(() => {
      if (cancelled) return
      // Anything that arrived while the fonts loaded is picked up here: the
      // binding reconciles the whole map once when it starts.
      sync = new BoardBinding(map, api, initial)
      people = new BoardPresence(awareness, api)
      binding.current = sync
      presence.current = people
    })
    return () => {
      cancelled = true
      sync?.destroy()
      people?.destroy()
      binding.current = null
      presence.current = null
    }
  }, [api, awareness, initial, map])

  useEffect(() => {
    if (!api) return
    if (active) api.refresh()
    else presence.current?.leave()
  }, [active, api])

  const groups = useMemo<PickerGroup<string>[]>(() => {
    const order: string[] = []
    const byLabel = new Map<string, Part[]>()
    for (const part of PARTS) {
      const label = KIND_LABEL[part.kind]
      if (!byLabel.has(label)) {
        byLabel.set(label, [])
        order.push(label)
      }
      byLabel.get(label)!.push(part)
    }
    return order.map((label) => ({
      label,
      options: byLabel.get(label)!.map((part) => ({
        value: part.id,
        label: part.label,
        keywords: part.aliases.join(' '),
        aside: (
          <img
            src={FILES_BY_ID[partFileId(part)]?.dataURL}
            alt=""
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          />
        ),
      })),
    }))
  }, [])

  const insert = (id: string) => {
    const part = PARTS.find((entry) => entry.id === id)
    if (!api || !part) return
    const state = api.getAppState()
    const zoom = state.zoom.value
    // Quick inserts stack down a column from the middle of the view, then
    // start the next column, so a burst of parts lands readable rather than
    // piled on one spot.
    const slot = inserted.current++ % 12
    const cx = state.width / 2 / zoom - state.scrollX + (Math.floor(slot / 4) - 1) * 240
    const cy = state.height / 2 / zoom - state.scrollY + ((slot % 4) - 1.5) * (BOX_H + 24)
    const { elements, group } = partElements(part, cx, cy)
    api.updateScene({
      elements: [...api.getSceneElementsIncludingDeleted(), ...elements],
      appState: selectionOf(elements, group),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
  }

  const convert = (textId: string) => {
    if (!api) return
    const scene = api.getSceneElementsIncludingDeleted()
    const text = scene.find((element) => element.id === textId)
    if (!text || text.type !== 'text' || text.isDeleted || text.containerId) return
    const part = partForText(text.originalText || text.text)
    if (!part) return
    const { elements, group } = partElements(part, text.x + text.width / 2, text.y + text.height / 2)
    api.updateScene({
      elements: [
        ...scene.map((element) => (element.id === textId ? newElementWith(element, { isDeleted: true }) : element)),
        ...elements,
      ],
      appState: selectionOf(elements, group),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
  }

  const dropForeignImages = () => {
    if (!api) return
    const scene = api.getSceneElementsIncludingDeleted()
    api.updateScene({
      elements: scene.map((element) => (isForeignImage(element) ? newElementWith(element, { isDeleted: true }) : element)),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    })
    api.setToast({ message: 'Images are not shared on the board', duration: 2500 })
  }

  const onChange = (elements: readonly OrderedExcalidrawElement[], appState: AppState) => {
    // Pasted and dropped images would need their bytes sent to every seat,
    // which is exactly what the kit's local pictures avoid. They are taken
    // back out rather than left visible to one person only.
    if (elements.some(isForeignImage)) {
      setTimeout(dropForeignImages, 0)
      return
    }
    binding.current?.local(elements)

    const now = appState.editingTextElement?.id ?? null
    const finished = editing.current && editing.current !== now ? editing.current : null
    editing.current = now
    // Outside the change handler, so the scene is not rewritten mid update.
    if (finished) setTimeout(() => convert(finished), 0)
  }

  const menu = (
    <Picker
      id="board-add-part"
      label="Components"
      size="sm"
      align="end"
      value=""
      placeholder="Add component"
      searchPlaceholder="Search, e.g. redis or queue"
      emptyText="Not in the kit. A text box works too."
      onChange={insert}
      groups={groups}
    />
  )

  return (
    <div className="room-board h-full w-full min-w-0">
      {active && toolbar && createPortal(menu, toolbar)}
      <Excalidraw
        excalidrawAPI={setApi}
        initialData={{
          elements: initial,
          files: FILES_BY_ID,
          scrollToContent: initial.length > 0,
          appState: { viewBackgroundColor: '#ffffff' },
        }}
        theme={theme}
        isCollaborating
        name="System design"
        onChange={onChange}
        onPointerUpdate={(payload) => {
          if (active) presence.current?.pointer(payload)
        }}
        UIOptions={{
          tools: { image: false },
          canvasActions: {
            changeViewBackgroundColor: false,
            clearCanvas: canClear,
            export: false,
            loadScene: false,
            saveToActiveFile: false,
            saveAsImage: true,
            toggleTheme: null,
          },
        }}
      >
        <MainMenu>
          <MainMenu.DefaultItems.SaveAsImage />
          {canClear && <MainMenu.DefaultItems.ClearCanvas />}
          <MainMenu.DefaultItems.Help />
        </MainMenu>
        <WelcomeScreen>
          <WelcomeScreen.Center>
            <WelcomeScreen.Center.Heading>System design board</WelcomeScreen.Center.Heading>
            <WelcomeScreen.Center.Heading>
              Type redis, kafka or lb in a text box
            </WelcomeScreen.Center.Heading>
          </WelcomeScreen.Center>
        </WelcomeScreen>
      </Excalidraw>
    </div>
  )
}
