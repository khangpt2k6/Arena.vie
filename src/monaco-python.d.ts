// Monaco ships the basic-language grammars as plain JavaScript with no types.
// We import the Python one so the editor can extend it instead of copying it.
declare module 'monaco-editor/esm/vs/basic-languages/python/python' {
  import type { languages } from 'monaco-editor/esm/vs/editor/editor.api'

  export const conf: languages.LanguageConfiguration
  export const language: languages.IMonarchLanguage
}
