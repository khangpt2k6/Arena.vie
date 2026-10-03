/**
 * The one place Monaco is loaded, configured and themed.
 *
 * Two editors mount Monaco: the practice page's `CodeEditor` and the interview
 * room's `CollabEditor`. Both are lazy, and whichever one the visitor reaches
 * first is the one that decides which Monaco the app gets. Doing this setup
 * inside `CodeEditor` meant a room opened without ever loading that module:
 * `@monaco-editor/react` then fell back to fetching Monaco from the CDN, a
 * second instance that has never seen `defineTheme`, so `arena-vie-light`
 * resolved to nothing and Monaco silently served stock `vs` with the stock
 * Python grammar. A room looked like a different product to the same file.
 *
 * Importing this module is what registers everything, so both editors import
 * it and neither owns it.
 */
// Only the editor core plus the three grammars this app offers. Importing the
// `monaco-editor` barrel would also bundle every other language and the
// TypeScript, JSON, HTML and CSS language services.
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/editor/editor.all.js'
// Python is registered by registerEditorTheme instead of by its contribution
// file, so the extended grammar cannot be overwritten by a late dynamic import.
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution.js'
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { loader } from '@monaco-editor/react'
import { registerEditorTheme } from './editorTheme'

self.MonacoEnvironment = { getWorker: () => new editorWorker() }
registerEditorTheme(monaco)
loader.config({ monaco })

// Dev only handle so browser automation can drive the editor.
if (import.meta.env.DEV) {
  ;(window as unknown as { monaco?: typeof monaco }).monaco = monaco
}

export default monaco
