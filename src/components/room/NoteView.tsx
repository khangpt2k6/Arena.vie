import { useMemo } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { noteExtensions, offsetClock, toNoteHtml, wallClock } from '../../lib/room/notesDoc'
import './notes.css'

/** Saved notes, read back: each line keeps its time, plus how far into the room it was. */
export default function NoteView({ body, origin }: { body: string; origin?: number }) {
  const extensions = useMemo(
    () =>
      noteExtensions({
        label: origin ? (at) => `${wallClock(at).slice(0, 5)} ${offsetClock(at, origin)}` : wallClock,
      }),
    [origin],
  )
  const editor = useEditor({ extensions, content: toNoteHtml(body), editable: false }, [body, extensions])
  return (
    <div className={`notes-doc notes-read ${origin ? 'notes-wide' : ''}`}>
      <EditorContent editor={editor} />
    </div>
  )
}
