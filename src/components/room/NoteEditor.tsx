import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import { TONES, noteExtensions, notesAsText, toNoteHtml, wallClock } from '../../lib/room/notesDoc'
import type { Tone } from '../../lib/room/notesDoc'
import './notes.css'

/** The live pad: rich text, a time on every line, shortcuts for everything. */

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const MOD = MAC ? '⌘' : 'Ctrl'
const ALT = MAC ? '⌥' : 'Alt'

const keys = (combo: string) => combo.replaceAll('Mod', MOD).replaceAll('Alt', ALT)

function Icon({ d, fill = false }: { d: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d={d}
        fill={fill ? 'currentColor' : 'none'}
        stroke={fill ? 'none' : 'currentColor'}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const ICON = {
  undo: 'M5.5 4 2.5 7l3 3M3 7h6.5a3.5 3.5 0 0 1 0 7H8',
  redo: 'M10.5 4l3 3-3 3M13 7H6.5a3.5 3.5 0 0 0 0 7H8',
  mark: 'M3 13h6M9.5 3.5l3 3-5.5 5.5H4v-3l5.5-5.5Z',
  code: 'M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3',
  bullet: 'M6.5 4.5h7M6.5 8h7M6.5 11.5h7M3 4.5h.01M3 8h.01M3 11.5h.01',
  ordered: 'M7 4.5h6.5M7 8h6.5M7 11.5h6.5M2.5 3.5l1-.5v3M2.5 9.5c.2-.6 1.8-.6 1.8.3 0 .6-1.8 1.4-1.8 2h1.9',
  task: 'M2.5 4.5 3.7 5.7 6 3.4M2.5 10.5l1.2 1.2L6 9.4M8.5 4.5h5M8.5 10.5h5',
  quote: 'M3 5.5h3.5v3H4.5c0 1.5.5 2.5 2 3M9.5 5.5H13v3h-2c0 1.5.5 2.5 2 3',
  copy: 'M5.5 5.5V3.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M3.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z',
  check: 'M3 8.5 6.5 12 13 4.5',
  keys: 'M2.5 4.5h11v7h-11zM5 7h.01M8 7h.01M11 7h.01M5.5 9.5h5',
}

function Tool({
  label,
  combo,
  active,
  disabled,
  onClick,
  tone,
  children,
}: {
  label: string
  combo?: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  tone?: Tone
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="notes-tool press"
      title={combo ? `${label}  ${keys(combo)}` : label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      data-tone={tone}
      disabled={disabled}
      // Keep the caret where it was: a click on the bar must not blur the pad.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function currentTone(editor: Editor): Tone | null {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth)
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      return (node.attrs.tone as Tone | null) ?? null
    }
  }
  return null
}

function setTone(editor: Editor, tone: Tone) {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth)
    if (node.type.name === 'paragraph' || node.type.name === 'heading') {
      const next = node.attrs.tone === tone ? null : tone
      editor.chain().focus().updateAttributes(node.type.name, { tone: next }).run()
      return
    }
  }
}

const SHORTCUTS: [string, string][] = [
  ['Bold', 'Mod+B'],
  ['Italic', 'Mod+I'],
  ['Underline', 'Mod+U'],
  ['Strike', 'Mod+Shift+S'],
  ['Highlight', 'Mod+Shift+H'],
  ['Inline code', 'Mod+E'],
  ['Heading', 'Mod+Alt+2'],
  ['Subheading', 'Mod+Alt+3'],
  ['Bullets', 'Mod+Shift+8'],
  ['Numbered', 'Mod+Shift+7'],
  ['Checklist', 'Mod+Shift+9'],
  ['Quote', 'Mod+Shift+B'],
  ['Indent / outdent', 'Tab / Shift+Tab'],
  ['Signal', 'Alt+1'],
  ['Concern', 'Alt+2'],
  ['Question', 'Alt+3'],
  ['Undo / redo', 'Mod+Z / Mod+Shift+Z'],
  ['Paste as plain text', 'Mod+Shift+V'],
]

function LiveClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span className="font-mono text-[10.5px] tabular-nums text-muted" title="Next line is stamped with this time">
      {wallClock(now)}
    </span>
  )
}

export default function NoteEditor({
  initial,
  onChange,
  disabled = false,
}: {
  initial: string
  onChange: (html: string) => void
  disabled?: boolean
}) {
  const [showKeys, setShowKeys] = useState(false)
  const [copied, setCopied] = useState(false)
  const extensions = useMemo(() => noteExtensions({ placeholder: 'Notes on the candidate' }), [])

  const editor = useEditor({
    extensions,
    content: toNoteHtml(initial),
    editable: !disabled,
    autofocus: false,
    editorProps: { attributes: { spellcheck: 'true', 'aria-label': 'Interview notes' } },
    onUpdate: ({ editor: live }) => onChange(live.isEmpty ? '' : live.getHTML()),
  })

  useEffect(() => {
    editor?.setEditable(!disabled)
  }, [disabled, editor])

  const state = useEditorState({
    editor,
    selector: ({ editor: live }) =>
      live
        ? {
            bold: live.isActive('bold'),
            italic: live.isActive('italic'),
            underline: live.isActive('underline'),
            strike: live.isActive('strike'),
            highlight: live.isActive('highlight'),
            code: live.isActive('code'),
            h2: live.isActive('heading', { level: 2 }),
            h3: live.isActive('heading', { level: 3 }),
            bullet: live.isActive('bulletList'),
            ordered: live.isActive('orderedList'),
            task: live.isActive('taskList'),
            quote: live.isActive('blockquote'),
            tone: currentTone(live),
            canUndo: live.can().undo(),
            canRedo: live.can().redo(),
          }
        : null,
  })

  const copyAll = async () => {
    if (!editor) return
    try {
      await navigator.clipboard.writeText(notesAsText(editor.state.doc))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // Clipboard blocked. Select-all and Ctrl+C still works.
    }
  }

  if (!editor || !state) return null
  const run = () => editor.chain().focus()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex shrink-0 flex-wrap items-center gap-0.5 border-y border-line bg-surface/60 px-2 py-1"
      >
        <Tool label="Undo" combo="Mod+Z" disabled={!state.canUndo} onClick={() => run().undo().run()}>
          <Icon d={ICON.undo} />
        </Tool>
        <Tool label="Redo" combo="Mod+Shift+Z" disabled={!state.canRedo} onClick={() => run().redo().run()}>
          <Icon d={ICON.redo} />
        </Tool>
        <span className="notes-sep" />
        <Tool label="Bold" combo="Mod+B" active={state.bold} onClick={() => run().toggleBold().run()}>
          <span className="font-extrabold">B</span>
        </Tool>
        <Tool label="Italic" combo="Mod+I" active={state.italic} onClick={() => run().toggleItalic().run()}>
          <span className="font-serif italic">I</span>
        </Tool>
        <Tool label="Underline" combo="Mod+U" active={state.underline} onClick={() => run().toggleUnderline().run()}>
          <span className="underline underline-offset-2">U</span>
        </Tool>
        <Tool label="Strike" combo="Mod+Shift+S" active={state.strike} onClick={() => run().toggleStrike().run()}>
          <span className="line-through">S</span>
        </Tool>
        <Tool label="Highlight" combo="Mod+Shift+H" active={state.highlight} onClick={() => run().toggleHighlight().run()}>
          <Icon d={ICON.mark} />
        </Tool>
        <Tool label="Code" combo="Mod+E" active={state.code} onClick={() => run().toggleCode().run()}>
          <Icon d={ICON.code} />
        </Tool>
        <span className="notes-sep" />
        <Tool label="Heading" combo="Mod+Alt+2" active={state.h2} onClick={() => run().toggleHeading({ level: 2 }).run()}>
          H1
        </Tool>
        <Tool label="Subheading" combo="Mod+Alt+3" active={state.h3} onClick={() => run().toggleHeading({ level: 3 }).run()}>
          H2
        </Tool>
        <Tool label="Bullets" combo="Mod+Shift+8" active={state.bullet} onClick={() => run().toggleBulletList().run()}>
          <Icon d={ICON.bullet} />
        </Tool>
        <Tool label="Numbered" combo="Mod+Shift+7" active={state.ordered} onClick={() => run().toggleOrderedList().run()}>
          <Icon d={ICON.ordered} />
        </Tool>
        <Tool label="Checklist" combo="Mod+Shift+9" active={state.task} onClick={() => run().toggleTaskList().run()}>
          <Icon d={ICON.task} />
        </Tool>
        <Tool label="Quote" combo="Mod+Shift+B" active={state.quote} onClick={() => run().toggleBlockquote().run()}>
          <Icon d={ICON.quote} />
        </Tool>
        <span className="notes-sep" />
        {TONES.map(({ tone, label, key }) => (
          <Tool
            key={tone}
            label={label}
            combo={key}
            tone={tone}
            active={state.tone === tone}
            onClick={() => setTone(editor, tone)}
          >
            <span className="flex items-center gap-1 px-0.5 text-[11px]">
              <span className="notes-dot" />
              <span className="hidden xl:inline">{label}</span>
            </span>
          </Tool>
        ))}
        <span className="ml-auto flex items-center gap-1 pl-1">
          <LiveClock />
          <Tool label={copied ? 'Copied' : 'Copy all with times'} onClick={() => void copyAll()}>
            <Icon d={copied ? ICON.check : ICON.copy} />
          </Tool>
          <Tool label="Shortcuts" active={showKeys} onClick={() => setShowKeys((open) => !open)}>
            <Icon d={ICON.keys} />
          </Tool>
        </span>
      </div>

      {showKeys && (
        <div className="notes-keys animate-slide-in grid shrink-0 grid-cols-2 gap-x-4 gap-y-1 border-b border-line bg-surface px-3 py-2 text-[11px] text-ink-soft">
          {SHORTCUTS.map(([label, combo]) => (
            <span key={label} className="flex items-center justify-between gap-2">
              <span className="truncate">{label}</span>
              <span className="flex shrink-0 gap-0.5">
                {keys(combo)
                  .split(' / ')
                  .map((part) => (
                    <kbd key={part}>{part}</kbd>
                  ))}
              </span>
            </span>
          ))}
        </div>
      )}

      <div
        className="notes-doc min-h-0 flex-1 cursor-text overflow-y-auto"
        onMouseDown={(event) => {
          // A click below the last line lands in the pad instead of nowhere.
          if (event.target === event.currentTarget) {
            event.preventDefault()
            editor.commands.focus('end')
          }
        }}
      >
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  )
}
