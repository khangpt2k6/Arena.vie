import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import type { Monaco } from '@monaco-editor/react'
// Side effect import, and not optional: without it @monaco-editor/react pulls
// its own Monaco off the CDN, which has never been handed this app's themes or
// its Python grammar, so a room renders in stock `vs`. See src/lib/monacoBoot.ts.
import '../../lib/monacoBoot'
import * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import { MonacoBinding } from 'y-monaco'
import { EDITOR_FONT, editorThemeName } from '../../lib/editorTheme'
import { attachLint } from '../../lib/lint'
import { useResolvedTheme } from '../../hooks/useTheme'

interface Props {
  text: Y.Text
  awareness: Awareness
  language: string
  readOnly?: boolean
}

/**
 * Monaco bound to a Yjs text through y-monaco.
 *
 * The binding is what makes multiple typists safe: it turns Monaco edits into
 * Yjs operations and applies remote operations back, keeping every caret and
 * selection anchored to a position in the CRDT rather than to a line number
 * that a remote edit could move.
 */
export default function CollabEditor({ text, awareness, language, readOnly }: Props) {
  const theme = useResolvedTheme()
  const bindingRef = useRef<MonacoBinding | null>(null)
  const styleRef = useRef<HTMLStyleElement | null>(null)

  // Remote carets are drawn by y-monaco as decorations named after the client
  // id, so the colours have to be injected as CSS rather than set inline.
  useEffect(() => {
    const style = document.createElement('style')
    document.head.append(style)
    styleRef.current = style

    const paint = () => {
      const rules: string[] = []
      awareness.getStates().forEach((state, clientId) => {
        const user = (state as { user?: { name?: string; colour?: string } }).user
        if (!user?.colour) return
        const label = (user.name ?? '').replace(/['\\]/g, '')
        rules.push(
          // A little more than a tint, so a remote selection is legible next to
          // Monaco's own without swamping the token colours underneath it.
          `.yRemoteSelection-${clientId} { background-color: ${user.colour}2e; border-radius: 2px; }`,
          // The head is the caret itself: a solid 2px rule in the seat colour,
          // the same colour as the ring on that person's roster avatar and
          // video tile. The caret and its name tab are the largest the seat
          // colour ever gets in the room.
          `.yRemoteSelectionHead-${clientId} { position: absolute; z-index: 6; border-left: 2px solid ${user.colour}; border-radius: 1px; height: 100%; box-sizing: border-box; }`,
          // The name rides above the caret as a tab, square on the corner that
          // meets the caret so the two read as one object.
          `.yRemoteSelectionHead-${clientId}::after { content: '${label}'; position: absolute; top: -1.45em; left: -2px; padding: 0 4px; font-size: 10px; line-height: 1.45em; white-space: nowrap; color: #fff; background-color: ${user.colour}; border-radius: 3px 3px 3px 0; }`,
        )
      })
      style.textContent = rules.join('\n')
    }

    paint()
    awareness.on('change', paint)
    return () => {
      awareness.off('change', paint)
      style.remove()
      styleRef.current = null
    }
  }, [awareness])

  const onMount = (instance: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    const model = instance.getModel()
    if (!model) return
    // Monaco picks its line ending from the platform, so a Windows peer would
    // normalise the document to CRLF and write that back through the binding
    // while a Linux peer wrote LF. The two then keep rewriting each other's
    // newlines. Pinning both ends to LF removes the disagreement.
    model.setEOL(monaco.editor.EndOfLineSequence.LF)
    bindingRef.current = new MonacoBinding(text, model, new Set([instance]), awareness)
    // The room is saved as it is typed. Swallow Ctrl+S, or the browser's Save
    // Page dialog takes focus (a proctored seat reads that as leaving) and the
    // caret is gone when it closes.
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => undefined)
    // Each seat lints its own copy, so a remote edit is underlined here too.
    attachLint(instance, monaco)
  }

  useEffect(() => {
    return () => {
      bindingRef.current?.destroy()
      bindingRef.current = null
    }
  }, [])

  return (
    <Editor
      height="100%"
      language={language}
      theme={editorThemeName(theme)}
      onMount={onMount}
      loading={<EditorSkeleton />}
      className="min-w-0"
      wrapperProps={{ className: 'min-w-0' }}
      options={{
        readOnly,
        // Underlines show on a read-only seat too. Monaco's default hides them.
        renderValidationDecorations: 'on',
        fontSize: 14,
        lineHeight: 22,
        fontFamily: EDITOR_FONT,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 12, bottom: 12 },
        tabSize: 4,
        insertSpaces: true,
        automaticLayout: true,
        smoothScrolling: true,
        // The shared theme tints the current line cream, which on a sheet
        // the whole room stares at was the largest patch of amber on screen.
        // In the room the mark stays in the gutter, and the room's own sheet
        // (`.room-editor` in index.css) paints it neutral, and redraws the
        // caret, selection and highlights in aurora. The practice editor
        // keeps the full line and the shared theme.
        renderLineHighlight: 'gutter',
        // The room's panels take their depth from value alone, so the scroll
        // edge does not add a shadow of its own.
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
        overviewRulerLanes: 0,
        bracketPairColorization: { enabled: true },
        guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: false },
        renderWhitespace: 'selection',
        stickyScroll: { enabled: false },
      }}
    />
  )
}

/**
 * Monaco arrives as its own chunk, so the first paint of a room would
 * otherwise be an empty rectangle. Shaped bars in the gutter and the text
 * column say what is coming and roughly where it will be.
 */
const SKELETON_WIDTHS = ['52%', '74%', '38%', '66%', '46%', '80%', '30%', '58%', '70%', '42%']

function EditorSkeleton() {
  return (
    <div className="h-full w-full min-w-0 overflow-hidden bg-surface px-4 pt-3" aria-hidden>
      {SKELETON_WIDTHS.map((width, index) => (
        <div key={index} className="flex items-center gap-4" style={{ height: 21 }}>
          <span className="room-skel h-2 w-3 shrink-0 opacity-60" />
          <span className="room-skel h-2.5" style={{ width, animationDelay: `${index * 70}ms` }} />
        </div>
      ))}
    </div>
  )
}
