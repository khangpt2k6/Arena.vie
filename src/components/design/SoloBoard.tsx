import { useEffect, useMemo, useState } from 'react'
import * as Y from 'yjs'
import { Awareness } from 'y-protocols/awareness'
import Board from '../room/Board'
import { boardGeneration, boardKey } from './boardStore'

/**
 * The interview room's whiteboard, for one person.
 *
 * The room's board keeps its scene in a Y.Doc so two seats can share it. Here
 * the doc is local and lives in this browser's localStorage, one per problem,
 * so the same component (and its kit of Redis, Kafka and load balancer parts)
 * works on the practice page without a room or a server.
 *
 * Stored apart from the synced drafts on purpose: a drawing is far bigger than
 * the written answers and has no business riding every progress sync.
 */
/** Past this a save is skipped rather than risk filling the origin's quota. */
const MAX_CHARS = 2_000_000
const SAVE_MS = 800

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000))
  }
  return btoa(binary)
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

function loadDoc(slug: string): Y.Doc {
  const doc = new Y.Doc()
  try {
    const stored = localStorage.getItem(boardKey(slug))
    if (stored) Y.applyUpdate(doc, fromBase64(stored))
  } catch {
    // A corrupt or blocked entry starts a blank board rather than a broken one.
  }
  return doc
}

export default function SoloBoard({ slug }: { slug: string }) {
  const doc = useMemo(() => loadDoc(slug), [slug])
  // Made in an effect, not a memo: an Awareness runs a timer, so it has to be
  // destroyed, and StrictMode's second mount needs a fresh one rather than
  // the one its first cleanup destroyed.
  const [awareness, setAwareness] = useState<Awareness | null>(null)
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    const generation = boardGeneration(slug)
    let timer: ReturnType<typeof setTimeout> | null = null
    const save = () => {
      timer = null
      // Cleared since this board loaded: its scene is the one being thrown away.
      if (boardGeneration(slug) !== generation) return
      try {
        const text = toBase64(Y.encodeStateAsUpdate(doc))
        if (text.length <= MAX_CHARS) localStorage.setItem(boardKey(slug), text)
      } catch {
        /* Quota or blocked storage. The board still works for this visit. */
      }
    }
    const onUpdate = () => {
      if (timer === null) timer = setTimeout(save, SAVE_MS)
    }
    doc.on('update', onUpdate)
    return () => {
      doc.off('update', onUpdate)
      if (timer !== null) {
        clearTimeout(timer)
        save()
      }
    }
  }, [doc, slug])

  useEffect(() => {
    const next = new Awareness(doc)
    setAwareness(next)
    return () => {
      next.destroy()
      setAwareness(null)
    }
  }, [doc])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <p className="min-w-0 truncate text-[12px] text-muted">Saved in this browser. Type redis, kafka or lb in a text box to drop in a part.</p>
        <div ref={setToolbar} className="shrink-0" />
      </div>
      <div className="room-board-tile min-h-0 flex-1">
        {awareness && <Board doc={doc} awareness={awareness} active canClear toolbar={toolbar} />}
      </div>
    </div>
  )
}
