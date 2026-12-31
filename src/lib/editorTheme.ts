/**
 * Syntax colours for the editor.
 *
 * Monaco's stock Python grammar emits only seven token types, so `def`, `self`,
 * `None` and `len` all arrive as one `keyword` token and end up the same blue.
 * The panels already tell those apart through src/lib/highlight.ts, which left
 * the editor as the least coloured surface in the app. This closes that gap:
 * the grammar below splits the same categories highlight.ts uses.
 *
 * The colours themselves are not here. They live in src/lib/syntaxPalette.ts,
 * which is also what stamps the `hl-` custom properties the read-only panels
 * read, so the editor and the panels cannot drift apart. Monaco needs literals
 * in `defineTheme` and cannot read a CSS variable, which is why that module is
 * TypeScript rather than CSS.
 */
import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api'
import {
  conf as pythonConf,
  language as pythonLanguage,
} from 'monaco-editor/esm/vs/basic-languages/python/python'
import { EDITOR_CHROME, SYNTAX } from './syntaxPalette'
import type { ThemeName } from './syntaxPalette'

/** The Monaco theme name for a resolved theme. */
/**
 * The font both code editors type in.
 *
 * Consolas leads on purpose rather than `ui-monospace`: the generic keyword
 * lets the browser pick, which on Windows lands on whatever mono it feels like
 * that release, and the answer is worth pinning. Consolas is the clearest of
 * what ships there - a slashed zero, an l with a tail, a 1 with a base - and
 * SF Mono and Menlo cover macOS behind it.
 *
 * Monaco measures one character and multiplies, so everything in this list has
 * to be monospace. A proportional face renders, but the caret and the
 * selection drift further from the glyphs with every column.
 */
export const EDITOR_FONT =
  'Consolas, "Cascadia Mono", "SF Mono", Menlo, ui-monospace, monospace'

export function editorThemeName(theme: ThemeName): string {
  return theme === 'dark' ? 'arena-vie-dark' : 'arena-vie-light'
}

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

/** Monaco wants a hex with no leading hash in a rule's foreground. */
function bare(hex: string): string {
  return hex.replace('#', '')
}

/**
 * The three nesting colours for matched brackets.
 *
 * These stay local because the editor is their only consumer. The read only
 * panels do not colour brackets by depth, so putting them in the shared
 * palette would be inventing a contract nothing reads.
 */
const BRACKETS: Record<ThemeName, [string, string, string]> = {
  light: ['#0431fa', '#319331', '#7b3814'],
  dark: ['#94b7ff', '#7fd88f', '#e0a878'],
}

function buildTheme(name: ThemeName): Monaco.editor.IStandaloneThemeData {
  const token = SYNTAX[name]
  const chrome = EDITOR_CHROME[name]
  const [bracket1, bracket2, bracket3] = BRACKETS[name]

  return {
    base: name === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: bare(token.plain) },
      { token: 'comment', foreground: bare(token.com), fontStyle: 'italic' },
      { token: 'string', foreground: bare(token.str) },
      { token: 'string.escape', foreground: bare(token.str) },
      { token: 'number', foreground: bare(token.num) },
      { token: 'constant.language', foreground: bare(token.const) },
      { token: 'keyword', foreground: bare(token.kw) },
      { token: 'variable.language', foreground: bare(token.self) },
      { token: 'entity.name.function', foreground: bare(token.call) },
      {
        token: 'entity.name.function.declaration',
        foreground: bare(token.fn),
        fontStyle: 'bold',
      },
      { token: 'entity.name.type', foreground: bare(token.cls) },
      { token: 'tag', foreground: bare(token.dec) },
      { token: 'identifier', foreground: bare(token.plain) },
      { token: 'operator', foreground: bare(token.plain) },
      { token: 'delimiter', foreground: bare(token.plain) },
      // Java and C++ keep the base theme's defaults except for the two names
      // that differ.
      { token: 'type.identifier', foreground: bare(token.cls) },
      { token: 'annotation', foreground: bare(token.dec) },
    ],
    colors: {
      'editor.background': chrome.background,
      'editor.foreground': token.plain,
      'editorGutter.background': chrome.background,
      'editorLineNumber.foreground': chrome.lineNumber,
      'editorLineNumber.activeForeground': token.plain,
      'editor.lineHighlightBackground': chrome.lineHighlight,
      'editor.lineHighlightBorder': '#00000000',
      // Blue is the app's one accent, and a caret is where the action is.
      'editorCursor.foreground': chrome.accent,
      'editor.selectionBackground': chrome.selection,
      'editor.inactiveSelectionBackground': chrome.selectionSoft,
      'editor.selectionHighlightBackground': chrome.selectionSoft,
      'editor.wordHighlightBackground': chrome.wordHighlight,
      'editor.wordHighlightStrongBackground': chrome.wordHighlightStrong,
      // Indentation carries meaning in Python, so the active level is worth
      // brand in either theme.
      'editorIndentGuide.background1': chrome.indentGuide,
      'editorIndentGuide.activeBackground1': '#8fb0ff',
      'editorBracketMatch.background': chrome.bracketMatch,
      'editorBracketMatch.border': chrome.accent,
      'editorBracketHighlight.foreground1': bracket1,
      'editorBracketHighlight.foreground2': bracket2,
      'editorBracketHighlight.foreground3': bracket3,
      'editorBracketHighlight.unexpectedBracket.foreground': '#ef4743',
      'editorWhitespace.foreground': chrome.whitespace,
      'editorStickyScroll.background': chrome.background,
      'editorStickyScrollHover.background': chrome.stickyHover,
    },
  }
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
  // Both are defined up front. Switching then costs a setTheme call rather
  // than a define, which matters because the editor is already mounted by the
  // time anyone reaches for the toggle.
  monaco.editor.defineTheme(editorThemeName('light'), buildTheme('light'))
  monaco.editor.defineTheme(editorThemeName('dark'), buildTheme('dark'))
}
