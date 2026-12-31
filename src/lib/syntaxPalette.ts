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

/** One token category. Mirrors the `hl-` class suffixes in syntax.css. */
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
  // Only cls is a step darker, to stay 4.5:1 on the tint of an added line.
  light: {
    com: '#008000',
    str: '#a31515',
    kw: '#0000ff',
    const: '#0000ff',
    num: '#087b50',
    fn: '#795e26',
    call: '#795e26',
    bi: '#795e26',
    cls: '#1f7089',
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

/** The editor chrome, per theme: white paper or the app's night, and its blues. */
export interface EditorChrome {
  /** The caret and the box around a matched bracket. --color-brand in palette.css. */
  accent: string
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
    accent: '#2350ff',
    background: '#ffffff',
    lineNumber: '#8593bd',
    lineHighlight: '#f5f8ff',
    selection: '#cfdcff',
    selectionSoft: '#e7edff',
    wordHighlight: '#dfe7ff',
    wordHighlightStrong: '#cad7ff',
    indentGuide: '#e9edf8',
    bracketMatch: '#d8e2ff',
    whitespace: '#dbe2f3',
    stickyHover: '#f5f8ff',
  },
  dark: {
    accent: '#8fb0ff',
    background: '#0a1024',
    lineNumber: '#56628c',
    lineHighlight: '#121a37',
    selection: '#213a80',
    selectionSoft: '#182a5c',
    wordHighlight: '#1a2e63',
    wordHighlightStrong: '#223b7e',
    indentGuide: '#1c2647',
    bracketMatch: '#1d3169',
    whitespace: '#2b3763',
    stickyHover: '#121a37',
  },
}
