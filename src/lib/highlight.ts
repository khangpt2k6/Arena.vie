/**
 * A small Python highlighter for the read-only code the panels render.
 *
 * The editor already colours what you type, through Monaco's `vs` theme. This
 * exists so the reference solution and every snippet in a statement look the
 * same as the editor rather than a wall of black text. The token classes are
 * styled in syntax.css against the same palette Monaco uses.
 */

const KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if',
  'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'try', 'while', 'with', 'yield',
])

const CONSTANTS = new Set(['True', 'False', 'None'])

const BUILTINS = new Set([
  'abs', 'all', 'any', 'bool', 'dict', 'enumerate', 'filter', 'float',
  'getattr', 'hasattr', 'int', 'isinstance', 'len', 'list', 'map', 'max',
  'min', 'print', 'property', 'range', 'reversed', 'round', 'set', 'setattr',
  'sorted', 'str', 'sum', 'super', 'tuple', 'zip',
])

/** Exception types read as classes, which is what Monaco does too. */
const TYPES = new Set([
  'Exception', 'IndexError', 'KeyError', 'NotImplementedError', 'RuntimeError',
  'TypeError', 'ValueError', 'ZeroDivisionError',
])

const TOKEN = new RegExp(
  [
    '(#[^\\n]*)', // 1 comment
    // An unclosed one runs to the end, as in Monaco, so a docstring still being
    // typed in a replay reads as a string instead of scattered quote pairs.
    '("""[\\s\\S]*?(?:"""|$)|\'\'\'[\\s\\S]*?(?:\'\'\'|$))', // 2 triple quoted string
    '([rbfuRBFU]{0,2}"(?:\\\\.|[^"\\\\\\n])*"|[rbfuRBFU]{0,2}\'(?:\\\\.|[^\'\\\\\\n])*\')', // 3 string
    '(@[A-Za-z_]\\w*)', // 4 decorator
    '(\\b\\d[\\d_]*\\.?\\d*(?:[eE][+-]?\\d+)?\\b)', // 5 number
    '([A-Za-z_]\\w*)', // 6 identifier
  ].join('|'),
  'g',
)

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character])
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

function span(className: string, text: string): string {
  return '<span class="' + className + '">' + escapeHtml(text) + '</span>'
}

function classifyWord(word: string, previous: string, after: string): string | null {
  if (KEYWORDS.has(word)) return 'hl-kw'
  if (CONSTANTS.has(word)) return 'hl-const'
  if (word === 'self' || word === 'cls') return 'hl-self'
  if (previous === 'def') return 'hl-fn'
  if (previous === 'class') return 'hl-cls'
  if (TYPES.has(word)) return 'hl-cls'
  if (BUILTINS.has(word)) return 'hl-bi'
  // A bare Capitalised name is a class in practice, and colouring it reads well.
  if (/^[A-Z][A-Za-z0-9]*$/.test(word) && word.length > 1) return 'hl-cls'
  if (after === '(') return 'hl-call'
  return null
}

/** Turns raw Python source into HTML. The result is already escaped. */
export function highlightPython(source: string): string {
  let output = ''
  let index = 0
  let previousWord = ''

  TOKEN.lastIndex = 0
  let match = TOKEN.exec(source)
  while (match !== null) {
    output += escapeHtml(source.slice(index, match.index))
    const [text, comment, tripleString, string, decorator, number, word] = match

    if (comment !== undefined) {
      output += span('hl-com', text)
    } else if (tripleString !== undefined || string !== undefined) {
      output += span('hl-str', text)
    } else if (decorator !== undefined) {
      output += span('hl-dec', text)
    } else if (number !== undefined) {
      output += span('hl-num', text)
    } else if (word !== undefined) {
      // Immediately adjacent only. A gap before the bracket is prose, not a call.
      const after = source.charAt(match.index + text.length)
      const className = classifyWord(word, previousWord, after)
      output += className === null ? escapeHtml(text) : span(className, text)
      previousWord = word
    }

    if (comment === undefined && word === undefined) {
      // Strings, numbers and decorators end a def or class run.
      previousWord = ''
    }

    index = match.index + text.length
    TOKEN.lastIndex = index
    match = TOKEN.exec(source)
  }

  return output + escapeHtml(source.slice(index))
}

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for',
  'from', 'function', 'get', 'if', 'import', 'in', 'instanceof', 'let', 'new',
  'of', 'return', 'set', 'static', 'super', 'switch', 'throw', 'try', 'typeof',
  'var', 'void', 'while', 'yield',
])

const JS_CONSTANTS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity'])

const JS_BUILTINS = new Set(['console', 'queueMicrotask', 'setTimeout', 'setInterval', 'clearTimeout', 'globalThis'])

// 1 comment, 2 string or template, 3 number, 4 identifier.
const JS_TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?\b)|([A-Za-z_$][\w$]*)/g

/**
 * The JavaScript twin of `highlightPython`, for read-only snippets such as an
 * output quiz. Same token classes, so it picks up the same palette.
 */
export function highlightJavaScript(source: string): string {
  let output = ''
  let index = 0
  let previousWord = ''

  JS_TOKEN.lastIndex = 0
  let match = JS_TOKEN.exec(source)
  while (match !== null) {
    output += escapeHtml(source.slice(index, match.index))
    const [text, comment, string, number, word] = match

    if (comment !== undefined) {
      output += span('hl-com', text)
    } else if (string !== undefined) {
      output += span('hl-str', text)
    } else if (number !== undefined) {
      output += span('hl-num', text)
    } else if (word !== undefined) {
      const after = source.charAt(match.index + text.length)
      let className: string | null = null
      if (JS_KEYWORDS.has(word) && source.charAt(match.index - 1) !== '.') className = 'hl-kw'
      else if (JS_CONSTANTS.has(word)) className = 'hl-const'
      else if (word === 'this') className = 'hl-self'
      else if (previousWord === 'function') className = 'hl-fn'
      else if (previousWord === 'class' || previousWord === 'extends') className = 'hl-cls'
      else if (JS_BUILTINS.has(word)) className = 'hl-bi'
      else if (/^[A-Z][A-Za-z0-9]*$/.test(word) && word.length > 1) className = 'hl-cls'
      else if (after === '(') className = 'hl-call'
      output += className === null ? escapeHtml(text) : span(className, text)
      previousWord = word
    }

    if (word === undefined && comment === undefined) previousWord = ''

    index = match.index + text.length
    JS_TOKEN.lastIndex = index
    match = JS_TOKEN.exec(source)
  }

  return output + escapeHtml(source.slice(index))
}

/** Picks the highlighter for a language id; anything else is escaped plain text. */
export function highlightSource(source: string, language: string): string {
  if (language === 'python') return highlightPython(source)
  if (language === 'javascript' || language === 'typescript') return highlightJavaScript(source)
  return escapeHtml(source)
}

const CODE_BLOCK = /<pre><code>([\s\S]*?)<\/code><\/pre>/g

/**
 * Wraps highlighted source in the shell that carries a copy button.
 *
 * The button is part of the HTML rather than a React component because these
 * blocks reach the page through `dangerouslySetInnerHTML`, so React owns no
 * node inside them to hang a component off. One delegated click handler on the
 * panel picks the presses up.
 */
export function codeBlock(highlighted: string): string {
  // The button rides a zero height sticky strip at the top of the block rather
  // than being absolutely placed, so it stays reachable while you scroll a
  // ninety line reference implementation instead of disappearing off the top.
  return (
    '<div class="code-block">' +
    '<div class="code-copy-slot">' +
    '<button type="button" class="code-copy" aria-label="Copy this code">Copy</button>' +
    '</div><pre><code>' +
    highlighted +
    '</code></pre></div>'
  )
}

/**
 * Highlights every fenced block inside an authored HTML string, leaving inline
 * <code> spans alone because those are prose, not source.
 */
export function highlightCodeBlocks(html: string): string {
  return html.replace(CODE_BLOCK, (_full, body: string) =>
    codeBlock(highlightPython(unescapeHtml(body))),
  )
}

/**
 * Copies the block a `.code-copy` press belongs to. Returns false when the
 * click was not on a copy button, so a caller can treat it as an ordinary one.
 */
export function handleCodeCopy(target: EventTarget | null): boolean {
  const button = target instanceof Element ? target.closest('button.code-copy') : null
  if (!button) return false

  const source = button.closest('.code-block')?.querySelector('pre')
  if (!source) return true

  void navigator.clipboard?.writeText(source.textContent ?? '')
  button.textContent = 'Copied'
  // Restoring on a node React may have replaced is harmless, so no cleanup.
  window.setTimeout(() => {
    button.textContent = 'Copy'
  }, 1400)
  return true
}
