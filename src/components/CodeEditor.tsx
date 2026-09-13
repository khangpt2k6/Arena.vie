import { useEffect, useRef } from 'react'
import Editor, { loader, type OnMount } from '@monaco-editor/react'
// Only the editor core plus the three grammars this app offers. Importing the
// `monaco-editor` barrel would also bundle every other language and the
// TypeScript, JSON, HTML and CSS language services.
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/editor/editor.all.js'
// Python is registered by registerEditorTheme instead of by its contribution
// file, so the extended grammar cannot be overwritten by a late dynamic import.
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { editorThemeName, registerEditorTheme } from '../lib/editorTheme'
import { playKey } from '../lib/sound'
import { useResolvedTheme } from '../hooks/useTheme'

self.MonacoEnvironment = { getWorker: () => new editorWorker() }
registerEditorTheme(monaco)
loader.config({ monaco })

// Dev only handle so browser automation can drive the editor.
if (import.meta.env.DEV) {
  ;(window as unknown as { monaco?: typeof monaco }).monaco = monaco
}

interface Props {
  value: string
  language: string
  onChange: (value: string) => void
  readOnly?: boolean
  /**
   * Lines to flash once, as a 1-based inclusive range, or null.
   *
   * A tutorial step can put code into the buffer that the solver did not type:
   * the stubs a newly opened step brings, and the answer the escape hatch hands
   * over. Both land silently in a file long enough to scroll, so without this
   * the change is something they have to go and find. Passing a new object
   * replays the flash; passing null does nothing.
   */
  highlight?: { from: number; to: number } | null
}

export default function CodeEditor({
  value,
  language,
  onChange,
  readOnly,
  highlight,
}: Props) {
  // Both themes are defined at registration, so a flip is a re-render with a
  // different name rather than anything that touches the model or the caret.
  const theme = useResolvedTheme()
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const decorationsRef = useRef<string[]>([])

  /**
   * Paint the range, scroll it into view, and take the paint back off.
   *
   * The decoration is removed after the animation rather than left in place, so
   * a line the solver later edits does not keep wearing a highlight that was
   * about something that happened two steps ago.
   */
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !highlight) return

    editor.revealLineInCenterIfOutsideViewport(highlight.from)
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
      {
        range: {
          startLineNumber: highlight.from,
          startColumn: 1,
          endLineNumber: highlight.to,
          endColumn: 1,
        },
        options: { isWholeLine: true, className: 'stub-drop' },
      },
    ])

    const timer = window.setTimeout(() => {
      if (editorRef.current) {
        decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, [])
      }
    }, 2200)
    return () => window.clearTimeout(timer)
  }, [highlight])

  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      onChange={(next) => onChange(next ?? '')}
      // Keyed off the editor rather than `onChange`, so an arrow key still
      // clicks and a paste of forty lines is one sound rather than forty.
      // Monaco disposes its own listeners with the editor, so nothing here
      // outlives the component.
      onMount={(instance) => {
        editorRef.current = instance
        instance.onKeyDown(() => playKey())
      }}
      theme={editorThemeName(theme)}
      loading={<span className="text-xs text-muted">Loading the editor</span>}
      // Monaco writes a hard pixel width onto its own root and re-measures the
      // element it sits in. The wrapper is a grid item, so it defaults to
      // min-width:auto and cannot shrink below that pixel width: the editor
      // then observes a container it is itself holding open and never lays out
      // again. min-w-0 breaks the loop, so shrinking the window or dragging the
      // divider narrower actually reaches the editor.
      wrapperProps={{ className: 'min-w-0' }}
      options={{
        readOnly,
        fontSize: 13,
        lineHeight: 21,
        fontFamily: 'ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 12, bottom: 12 },
        renderLineHighlight: 'line',
        tabSize: 4,
        insertSpaces: true,
        automaticLayout: true,
        smoothScrolling: true,
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
        overviewRulerLanes: 0,
        bracketPairColorization: { enabled: true },
        // Indentation is syntax in Python, so mark the block the cursor is in.
        guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: false },
        matchBrackets: 'always',
        occurrencesHighlight: 'singleFile',
        selectionHighlight: true,
        renderWhitespace: 'selection',
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        stickyScroll: { enabled: true, maxLineCount: 3 },
      }}
    />
  )
}
