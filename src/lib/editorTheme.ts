/**
 * Syntax colours for the editor.
 *
 * Monaco's stock Python grammar emits only seven token types, so `def`, `self`,
 * `None` and `len` all arrive as one `keyword` token and end up the same blue.
 * The panels already tell those apart through src/lib/highlight.ts, which left
 * the editor as the least coloured surface in the app. This closes that gap:
 * the grammar below splits the same categories highlight.ts uses, and the theme
 * paints them with the same hex values index.css gives the `hl-` classes.
 *
 * Keep the two in step. A colour that changes here changes there as well.
 */
import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api'
import {
  conf as pythonConf,
  language as pythonLanguage,
} from 'monaco-editor/esm/vs/basic-languages/python/python'

export const EDITOR_THEME = 'oop-arena-light'

/** Mirrors the KEYWORDS set in highlight.ts. */
const KEYWORDS = [
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if',
  'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'try', 'while', 'with', 'yield',
]

const CONSTANTS = ['True', 'False', 'None']

const BUILTINS = [
  'abs', 'all', 'any', 'bool', 'dict', 'enumerate', 'filter', 'float',
  'getattr', 'hasattr', 'int', 'isinstance', 'len', 'list', 'map', 'max',
  'min', 'print', 'property', 'range', 'reversed', 'round', 'set', 'setattr',
  'sorted', 'str', 'sum', 'super', 'tuple', 'zip',
]

const TYPES = [
  'Exception', 'IndexError', 'KeyError', 'NotImplementedError', 'RuntimeError',
  'TypeError', 'ValueError', 'ZeroDivisionError',
]

/** Shared by every word rule. Only the fallback differs between them. */
const WORD_CASES = {
  '@keywords': 'keyword',
  '@constants': 'constant.language',
  '@selfWords': 'variable.language',
  '@types': 'entity.name.type',
  '@builtins': 'entity.name.function',
}

/**
 * The stock grammar with a wider root state.
 *
 * Only `root` and `whitespace` are replaced. Every string and f-string state is
 * reused as it ships, because that part of the grammar is a state machine that
 * is easy to get subtly wrong.
 */
const python: Monaco.languages.IMonarchLanguage = {
  ...pythonLanguage,
  keywords: KEYWORDS,
  constants: CONSTANTS,
  builtins: BUILTINS,
  types: TYPES,
  selfWords: ['self', 'cls'],
  tokenizer: {
    ...pythonLanguage.tokenizer,

    root: [
      { include: '@whitespace' },
      { include: '@numbers' },
      { include: '@strings' },

      [/@[a-zA-Z_]\w*/, 'tag'],

      // The name being declared, so a definition reads differently to a call.
      [/(def)(\s+)([a-zA-Z_]\w*)/, ['keyword', 'white', 'entity.name.function.declaration']],
      [/(class)(\s+)([a-zA-Z_]\w*)/, ['keyword', 'white', 'entity.name.type']],

      // A capitalised word is a class in practice. Checked before the call rule
      // so `LRUCache(2)` reads as a type rather than a function, which is the
      // order highlight.ts uses. `MAX_SIZE` fails the lookahead and falls
      // through to a plain identifier, and so does a single letter.
      [/[A-Z][A-Za-z0-9]+(?!\w)/, { cases: { ...WORD_CASES, '@default': 'entity.name.type' } }],

      // Immediately adjacent bracket only. A gap before it is prose, not a call.
      [/[a-zA-Z_]\w*(?=\()/, { cases: { ...WORD_CASES, '@default': 'entity.name.function' } }],
      [/[a-zA-Z_]\w*/, { cases: { ...WORD_CASES, '@default': 'identifier' } }],

      // The dot comes after @numbers, so `3.14` and `.5` are still one number.
      [/[,:;.]/, 'delimiter'],
      [/[{}[\]()]/, '@brackets'],
      [/[=+\-*/%<>!~^&|]+/, 'operator'],
    ],

    whitespace: [
      [/\s+/, 'white'],
      // The stock rule is anchored with `^`, which Monaco compiles to
      // matchOnlyAtLineStart, so a comment after code was never coloured.
      [/#.*$/, 'comment'],
      [/'''/, 'string', '@endDocString'],
      [/"""/, 'string', '@endDblDocString'],
    ],
  },
}

const theme: Monaco.editor.IStandaloneThemeData = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: '', foreground: '1f2328' },
    { token: 'comment', foreground: '008000', fontStyle: 'italic' },
    { token: 'string', foreground: 'a31515' },
    { token: 'string.escape', foreground: 'a31515' },
    { token: 'number', foreground: '098658' },
    { token: 'constant.language', foreground: '0000ff' },
    { token: 'keyword', foreground: '0000ff' },
    { token: 'variable.language', foreground: '001080' },
    { token: 'entity.name.function', foreground: '795e26' },
    { token: 'entity.name.function.declaration', foreground: '795e26', fontStyle: 'bold' },
    { token: 'entity.name.type', foreground: '267f99' },
    { token: 'tag', foreground: 'af00db' },
    { token: 'identifier', foreground: '1f2328' },
    { token: 'operator', foreground: '1f2328' },
    { token: 'delimiter', foreground: '1f2328' },
    // Java and C++ keep the vs defaults except for the two names that differ.
    { token: 'type.identifier', foreground: '267f99' },
    { token: 'annotation', foreground: 'af00db' },
  ],
  colors: {
    'editor.background': '#ffffff',
    'editor.foreground': '#1f2328',
    'editorGutter.background': '#ffffff',
    'editorLineNumber.foreground': '#b9bec4',
    'editorLineNumber.activeForeground': '#1f2328',
    'editor.lineHighlightBackground': '#fffaf0',
    'editor.lineHighlightBorder': '#00000000',
    'editorCursor.foreground': '#e08e0b',
    'editor.selectionBackground': '#ffe3b0',
    'editor.inactiveSelectionBackground': '#fff1d6',
    'editor.selectionHighlightBackground': '#fff1d6',
    'editor.wordHighlightBackground': '#ffeccc',
    'editor.wordHighlightStrongBackground': '#ffe0ad',
    // Indentation carries meaning in Python, so the active level is worth brand.
    'editorIndentGuide.background1': '#eceef0',
    'editorIndentGuide.activeBackground1': '#ffc46b',
    'editorBracketMatch.background': '#ffefd0',
    'editorBracketMatch.border': '#e08e0b',
    'editorBracketHighlight.foreground1': '#0431fa',
    'editorBracketHighlight.foreground2': '#319331',
    'editorBracketHighlight.foreground3': '#7b3814',
    'editorBracketHighlight.unexpectedBracket.foreground': '#ef4743',
    'editorWhitespace.foreground': '#e0e3e6',
    'editorStickyScroll.background': '#ffffff',
    'editorStickyScrollHover.background': '#f7f8fa',
  },
}

let registered = false

/**
 * Registers Python explicitly rather than through its lazy contribution file.
 * That contribution installs the stock tokenizer from a dynamic import, which
 * would resolve after us and quietly undo the grammar above.
 */
export function registerEditorTheme(monaco: typeof Monaco): void {
  if (registered) return
  registered = true

  monaco.languages.register({
    id: 'python',
    extensions: ['.py', '.rpy', '.pyw', '.cpy', '.gyp', '.gypi'],
    aliases: ['Python', 'py'],
  })
  monaco.languages.setLanguageConfiguration('python', pythonConf)
  monaco.languages.setMonarchTokensProvider('python', python)
  monaco.editor.defineTheme(EDITOR_THEME, theme)
}
