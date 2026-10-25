import type { editor } from 'monaco-editor'
import type { Monaco } from '@monaco-editor/react'
import { LANGUAGES, getRuntime } from './runtime'

const OWNER = 'arena-lint'
// Long enough not to lint every keystroke, short enough that the underline
// shows up while the line is still in mind.
const DELAY_MS = 350

/**
 * Underlines mistakes as the file changes, the way VS Code does.
 *
 * The runtime of the model's language does the work, in its worker, so the
 * rules are that language's own. A language with no linter simply gets no
 * marks. Every editor that mounts Monaco calls this from onMount, and it
 * tears itself down with the editor.
 */
export function attachLint(instance: editor.IStandaloneCodeEditor, monaco: Monaco): void {
  let timer = 0
  let alive = true

  const run = () => {
    const model = instance.getModel()
    if (!model) return
    const runtime = LANGUAGES.map(getRuntime).find((each) => each.monacoLanguage === model.getLanguageId())
    if (!runtime?.lint) {
      monaco.editor.setModelMarkers(model, OWNER, [])
      return
    }
    const version = model.getVersionId()
    runtime.lint(model.getValue()).then(
      (found) => {
        // An answer about text that has since changed would underline the
        // wrong characters. The newer lint is already on its way.
        if (!alive || model.isDisposed() || model.getVersionId() !== version) return
        monaco.editor.setModelMarkers(
          model,
          OWNER,
          found.map((mark) => ({
            severity: mark.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
            message: mark.message,
            startLineNumber: mark.line,
            startColumn: mark.column,
            endLineNumber: mark.endLine,
            endColumn: mark.endColumn,
          })),
        )
      },
      () => {
        // A worker torn down mid run takes queued lints with it. The next
        // edit lints again.
      },
    )
  }

  const schedule = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(run, DELAY_MS)
  }

  const subscriptions = [
    instance.onDidChangeModelContent(schedule),
    instance.onDidChangeModel(schedule),
    instance.onDidChangeModelLanguage(schedule),
  ]
  instance.onDidDispose(() => {
    alive = false
    window.clearTimeout(timer)
    for (const subscription of subscriptions) subscription.dispose()
  })
  schedule()
}
