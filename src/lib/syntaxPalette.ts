/**
 * The Python token colours, for both themes, in one place.
 *
 * Three surfaces paint the same tokens: Monaco in the editor, the `hl-` classes
 * in every read-only panel, and src/lib/highlight.ts which produces those class
 * names. Monaco needs literal hex in `defineTheme` and cannot read a CSS
 * variable, so the values live here and this module feeds both consumers. The
 * editor theme imports them directly; applyTheme stamps them onto :root as
 * custom properties for the stylesheet to read.
 *
 * This replaces the arrangement where index.css and editorTheme.ts each held
 * their own copy of the same eleven hexes, with a comment in each asking the
 * next person to keep them in step. Adding a second theme would have made that
 * four copies.
 */

/** One token category. Mirrors the `hl-` class suffixes in index.css. */
export type TokenId =
  | 'com'
  | 'str'
  | 'kw'
  | 'const'
  | 'num'
  | 'fn'
  | 'call'
  | 'bi'
  | 'cls'
  | 'dec'
  | 'self'
  | 'plain'

export type ThemeName = 'light' | 'dark'

export const SYNTAX: Record<ThemeName, Record<TokenId, string>> = {
  // Monaco's stock `vs` theme, which is what these panels have always shown.
  light: {
    com: '#008000',
    str: '#a31515',
    kw: '#0000ff',
    const: '#0000ff',
    num: '#098658',
    fn: '#795e26',
    call: '#795e26',
    bi: '#795e26',
    cls: '#267f99',
    dec: '#af00db',
    self: '#001080',
    plain: '#1f2328',
  },
  // Monaco's `vs-dark`. Taken as it ships rather than invented, because the
  // read-only panels have to match the editor exactly and this is the pairing
  // anyone who has opened a Python file in a dark editor already knows.
  dark: {
    com: '#6a9955',
    str: '#ce9178',
    kw: '#569cd6',
    const: '#569cd6',
    num: '#b5cea8',
    fn: '#dcdcaa',
    call: '#dcdcaa',
    bi: '#dcdcaa',
    cls: '#4ec9b0',
    dec: '#c586c0',
    self: '#9cdcfe',
    plain: '#d4d4d4',
  },
}

/** Every token id, so a consumer can walk the set without repeating it. */
export const TOKEN_IDS = Object.keys(SYNTAX.light) as TokenId[]

/**
 * The editor chrome, per theme. Only the values that differ between themes live
 * here; the brand accents are shared and stay in editorTheme.ts.
 */
export interface EditorChrome {
  background: string
  lineNumber: string
  lineHighlight: string
  selection: string
  selectionSoft: string
  wordHighlight: string
  wordHighlightStrong: string
  indentGuide: string
  bracketMatch: string
  whitespace: string
  stickyHover: string
}

export const EDITOR_CHROME: Record<ThemeName, EditorChrome> = {
  light: {
    background: '#ffffff',
    lineNumber: '#b9bec4',
    lineHighlight: '#f3fbf8',
    selection: '#c9f0e1',
    selectionSoft: '#e2f7ef',
    wordHighlight: '#daf4ea',
    wordHighlightStrong: '#c4eedd',
    indentGuide: '#eceef0',
    bracketMatch: '#d6f3e8',
    whitespace: '#e0e3e6',
    stickyHover: '#f7f8fa',
  },
  dark: {
    background: '#0f1513',
    lineNumber: '#5a626b',
    lineHighlight: '#16201d',
    selection: '#144536',
    selectionSoft: '#10342a',
    wordHighlight: '#123a2f',
    wordHighlightStrong: '#17493b',
    indentGuide: '#1f2a27',
    bracketMatch: '#12372c',
    whitespace: '#2f353c',
    stickyHover: '#16201d',
  },
}
