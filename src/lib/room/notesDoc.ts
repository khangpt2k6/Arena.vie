import { Extension } from '@tiptap/core'
import type { AnyExtension } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Mapping } from '@tiptap/pm/transform'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'

/**
 * The interviewer's notes as a document.
 *
 * Every line carries the wall clock time it was first typed (`data-at`, epoch
 * ms), so a note written at 10:42 still says 10:42 when it is read back. A line
 * can also carry a tone: a signal, a concern or a question. Both are block
 * attributes, stored in the HTML the pad already saves as its body.
 */

export type Tone = 'up' | 'down' | 'ask'

export const TONES: { tone: Tone; label: string; key: string }[] = [
  { tone: 'up', label: 'Signal', key: 'Alt+1' },
  { tone: 'down', label: 'Concern', key: 'Alt+2' },
  { tone: 'ask', label: 'Question', key: 'Alt+3' },
]

const BLOCKS = ['paragraph', 'heading']

export function wallClock(at: number): string {
  return new Date(at).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

/** "+12:30" from the start of the room. */
export function offsetClock(at: number, origin: number): string {
  const total = Math.max(0, Math.floor((at - origin) / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `+${h}:${mm}:${ss}` : `+${mm}:${ss}`
}

const stampKey = new PluginKey('noteStamp')

interface StampOptions {
  label: (at: number) => string
}

const Stamps = Extension.create<StampOptions>({
  name: 'noteStamp',
  // Ahead of the core keymap, so its Enter does not split the line first.
  priority: 1000,

  addOptions() {
    return { label: wallClock }
  },

  addGlobalAttributes() {
    const label = this.options.label
    return [
      {
        types: BLOCKS,
        attributes: {
          at: {
            default: null,
            // A split line is a new line: it gets its own time when typed into.
            keepOnSplit: false,
            parseHTML: (element) => {
              const value = Number(element.getAttribute('data-at'))
              return Number.isFinite(value) && value > 0 ? value : null
            },
            renderHTML: (attributes) =>
              attributes.at
                ? {
                    'data-at': String(attributes.at),
                    'data-stamp': label(attributes.at as number),
                    title: new Date(attributes.at as number).toLocaleString(),
                  }
                : {},
          },
          tone: {
            default: null,
            keepOnSplit: false,
            parseHTML: (element) => element.getAttribute('data-tone'),
            renderHTML: (attributes) => (attributes.tone ? { 'data-tone': attributes.tone } : {}),
          },
        },
      },
    ]
  },

  addProseMirrorPlugins() {
    const editor = this.editor
    return [
      new Plugin({
        key: stampKey,
        // Stamp a line on its first character, and clear the stamp when the
        // line is emptied, so retyping it later records the later time.
        appendTransaction(transactions, _old, state) {
          if (!editor.isEditable || !transactions.some((tr) => tr.docChanged)) return null
          // Only lines whose text this edit changed. A line that was merely
          // split off or moved, or a pad saved before stamps existed, keeps no
          // time rather than a made-up one.
          const mapping = new Mapping()
          for (const step of transactions) mapping.appendMapping(step.mapping)
          const back = mapping.invert()
          const now = Date.now()
          let tr = state.tr
          let changed = false
          state.doc.descendants((node: PMNode, pos: number) => {
            if (!BLOCKS.includes(node.type.name)) return true
            const text = node.textContent
            const filled = text.trim() !== ''
            if (filled && !node.attrs.at) {
              const result = back.mapResult(pos, 1)
              const prior = result.deleted ? null : _old.doc.nodeAt(result.pos)
              const same = prior !== null && prior.type === node.type && prior.textContent === text
              if (!same) {
                tr = tr.setNodeMarkup(pos, undefined, { ...node.attrs, at: now })
                changed = true
              }
            } else if (!filled && (node.attrs.at || node.attrs.tone)) {
              tr = tr.setNodeMarkup(pos, undefined, { ...node.attrs, at: null, tone: null })
              changed = true
            }
            return false
          })
          return changed ? tr : null
        },
      }),
    ]
  },

  addKeyboardShortcuts() {
    const toggle = (tone: Tone) => () => {
      const { $from } = this.editor.state.selection
      for (let depth = $from.depth; depth > 0; depth -= 1) {
        const node = $from.node(depth)
        if (!BLOCKS.includes(node.type.name)) continue
        const next = node.attrs.tone === tone ? null : tone
        return this.editor.commands.updateAttributes(node.type.name, { tone: next })
      }
      return false
    }
    return {
      Enter: () => {
        const { selection } = this.editor.state
        const { $from, empty } = selection
        const parent = $from.parent
        if (!empty || $from.parentOffset !== 0 || $from.depth !== 1) return false
        if (!BLOCKS.includes(parent.type.name) || parent.textContent === '') return false
        const before = $from.before()
        const { state, view } = this.editor
        const tr = state.tr.insert(before, state.schema.nodes.paragraph.create())
        tr.setSelection(TextSelection.create(tr.doc, before + 3))
        view.dispatch(tr.scrollIntoView())
        return true
      },
      'Alt-1': toggle('up'),
      'Alt-2': toggle('down'),
      'Alt-3': toggle('ask'),
    }
  },
})

export function noteExtensions({
  placeholder,
  label,
}: {
  placeholder?: string
  label?: (at: number) => string
} = {}): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      link: { openOnClick: false, autolink: true },
    }),
    Highlight,
    TaskList,
    TaskItem.configure({ nested: true }),
    Placeholder.configure({ placeholder: placeholder ?? '' }),
    Stamps.configure(label ? { label } : {}),
  ]
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** A pad saved before notes were rich text is plain lines. */
export function toNoteHtml(body: string): string {
  if (body.trim() === '') return ''
  if (body.trimStart().startsWith('<')) return body
  return body
    .split('\n')
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('')
}

/** The notes as plain lines, each prefixed with its time, for the clipboard. */
export function notesAsText(doc: PMNode): string {
  const lines: string[] = []
  doc.descendants((node) => {
    if (!BLOCKS.includes(node.type.name)) return true
    const text = node.textContent
    const at = node.attrs.at as number | null
    const tone = node.attrs.tone as Tone | null
    const mark = tone === 'up' ? '+ ' : tone === 'down' ? '! ' : tone === 'ask' ? '? ' : ''
    lines.push(at ? `[${wallClock(at)}] ${mark}${text}` : `${mark}${text}`)
    return false
  })
  return lines.join('\n').trim()
}
