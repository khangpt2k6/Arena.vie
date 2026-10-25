import Editor from '@monaco-editor/react'
// Side effect import: loads Monaco and defines both themes. See src/lib/monacoBoot.ts.
import '../../lib/monacoBoot'
import { EDITOR_FONT, editorThemeName } from '../../lib/editorTheme'
import { attachLint } from '../../lib/lint'
import { useResolvedTheme } from '../../hooks/useTheme'
import { monacoLanguage } from './workspaceState'

interface Props {
  /** Unique across problems, so two problems' main.py never share a model or an undo stack. */
  modelPath: string
  /** The file's own path, which decides the language. */
  path: string
  value: string
  onChange: (value: string) => void
  readOnly?: boolean
}

/**
 * One Monaco instance for every open file.
 *
 * `path` gives each file its own model, so switching tabs keeps each file's
 * cursor, scroll position and undo history, the way an editor does.
 */
export default function WorkspaceEditor({ modelPath, path, value, onChange, readOnly }: Props) {
  const theme = useResolvedTheme()
  return (
    <Editor
      height="100%"
      path={modelPath}
      language={monacoLanguage(path)}
      value={value}
      onChange={(next) => onChange(next ?? '')}
      theme={editorThemeName(theme)}
      loading={<span className="text-xs text-muted">Loading</span>}
      wrapperProps={{ className: 'min-w-0' }}
      onMount={(editor, monaco) => {
        // Files save as you type. Swallow Ctrl+S so the browser does not
        // offer to save the page.
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => undefined)
        attachLint(editor, monaco)
      }}
      options={{
        readOnly,
        // Underlines show on a read-only file too. Monaco's default hides them.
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
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
        overviewRulerLanes: 0,
        bracketPairColorization: { enabled: true },
        guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: false },
        renderWhitespace: 'selection',
        stickyScroll: { enabled: true, maxLineCount: 3 },
      }}
    />
  )
}
