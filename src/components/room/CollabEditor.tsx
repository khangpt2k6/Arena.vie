import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import type { Monaco } from '@monaco-editor/react'
import * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import { MonacoBinding } from 'y-monaco'
import { EDITOR_THEME } from '../../lib/editorTheme'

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
        rules.push(
          `.yRemoteSelection-${clientId} { background-color: ${user.colour}33; }`,
          `.yRemoteSelectionHead-${clientId} { position: absolute; border-left: 2px solid ${user.colour}; border-top: 2px solid ${user.colour}; height: 100%; box-sizing: border-box; }`,
          `.yRemoteSelectionHead-${clientId}::after { content: '${(user.name ?? '').replace(/'/g, '')}'; position: absolute; top: -1.35em; left: -2px; padding: 1px 4px; font-size: 10px; line-height: 1.3; white-space: nowrap; color: #fff; background-color: ${user.colour}; border-radius: 3px; }`,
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
      theme={EDITOR_THEME}
      onMount={onMount}
      loading={<span className="text-xs text-muted">Loading the editor</span>}
      wrapperProps={{ className: 'min-w-0' }}
      options={{
        readOnly,
        fontSize: 13,
        lineHeight: 21,
        fontFamily: 'ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 12, bottom: 12 },
        tabSize: 4,
        insertSpaces: true,
        automaticLayout: true,
        smoothScrolling: true,
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
        overviewRulerLanes: 0,
        bracketPairColorization: { enabled: true },
        guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: false },
        renderWhitespace: 'selection',
        stickyScroll: { enabled: false },
      }}
    />
  )
}
