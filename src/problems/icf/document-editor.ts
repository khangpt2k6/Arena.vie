import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './document-editor.reference.py?raw'
import runnerPython from './document-editor.runner.py?raw'
import starterPython from './document-editor.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>TextEditor</code>. Start with typing and backspace, then add a clipboard, undo/redo, and multiple documents.</p>
<h3>Text and cursor</h3>
<ul>
<li>Start with an empty string and cursor position 0. The cursor sits between characters: 0 is before the text and <code>len(text)</code> is after it. Spaces count as characters.</li>
<li>Keep the same editor across calls. Methods return strings or booleans as specified and never raise exceptions.</li>
</ul>
<pre><code>class TextEditor:
    def __init__(self)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 to 3 are the core. Level 4 is a stretch level.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
<p>Notion asks the history part of this (level 3) as a phone screen question.
PracHub (its text editor design question)
lists it for a Notion Software Engineer technical screen (13 August 2025): text is
appended at the end, deletes remove up to k characters from the end, and
the history uses two stacks, with edits that change nothing left off the
history, as in level 3 here.
<a href="https://www.interviewdb.io/question/notion/text-document" target="_blank" rel="noreferrer">InterviewDB</a>
lists "Text Document" with 18 reports, the last in September 2026, and the
<a href="https://www.1point3acres.com/interview/company/notion" target="_blank" rel="noreferrer">1point3acres Notion list</a>
has three 2025 phone screens on the same editor. All are full time loops.</p>
`

export const documentEditor: Problem = {
  slug: 'document-editor',
  title: 'Document Editor',
  difficulty: 'Hard',
  companies: ['notion'],
  budgetMinutes: 45,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Cursor editing', 'Edit history'],
  oopFocus: [
    'Send every text change through one replace step',
    'Record a change as an object that knows its own reverse',
    'Keep per document state in its own class, shared state on the facade',
  ],
  summary:
    'A four level text editor: typing at a cursor, selection with a clipboard, undo and redo, then several documents that share one clipboard.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Cursor editing',
      goal: 'Append, move, delete',
      description: 'One document, one cursor, and the three calls every later level builds on.',
      statement: `
<h3>Your task</h3>
<p>Edit one document. All three methods return the complete text after the call.</p>
<pre><code>class TextEditor:
    def append(self, text: str) -&gt; str
    def move(self, position: int) -&gt; str
    def delete(self, count: int) -&gt; str</code></pre>
<h3>Methods</h3>
<ul>
<li><code>append(text)</code>: insert at the cursor, keeping the characters to its right. Move the cursor to the end of the inserted text.</li>
<li><code>move(position)</code>: place the cursor there without changing text. Clamp values below 0 to 0 and values beyond the text to <code>len(text)</code>.</li>
<li><code>delete(count)</code>: backspace up to <code>count</code> characters before the cursor. Move the cursor left by the number removed. Leave all characters after it alone.</li>
</ul>
<h3>Inputs</h3>
<ul>
<li>Inserted text is non-empty and has no line breaks. Positions are integers; <code>count &gt;= 1</code>.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>text</code> is a non-empty string. It can contain spaces but no line breaks.</li>
  <li><code>position</code> is an <code>int</code>. It can be negative or larger than <code>len(text)</code>.</li>
  <li><code>count</code> is an <code>int</code> of at least <code>1</code>.</li>
</ul>
<h3>Example</h3>
<pre><code>editor = TextEditor()

editor.append("hello world")    # "hello world"
editor.move(5)                  # "hello world"
editor.append(",")              # "hello, world"
editor.move(100)                # "hello, world"
editor.delete(5)                # "hello, "
editor.append("there")          # "hello, there"</code></pre>
<p><code>move(100)</code> puts the cursor at <code>12</code>, the end of the
text, so <code>delete(5)</code> removes <code>"world"</code>.</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Selection and clipboard',
      goal: 'Select, copy, cut, paste',
      description: 'A selected range that the level 1 calls now replace.',
      statement: `
<h3>Your task</h3>
<p>Add selection, copy, cut, and paste. A selection is <code>text[start:end]</code>, with the end excluded.</p>
<pre><code>class TextEditor:
    def select(self, start: int, end: int) -&gt; str
    def copy(self) -&gt; str
    def cut(self) -&gt; str
    def paste(self) -&gt; str</code></pre>
<h3>New methods</h3>
<ul>
<li><code>select(start, end)</code>: clamp both positions to the document, replace any old selection, move the cursor to end, and return the selected text. Equal endpoints clear the selection and return <code>""</code>. Inputs satisfy <code>start &lt;= end</code>.</li>
<li><code>copy()</code>: replace the clipboard with the selected text and return it. Keep the selection active. With no selection, return the unchanged clipboard.</li>
<li><code>cut()</code>: copy the selection, remove it, put the cursor at its start, and clear the selection. Return the whole text. With no selection, change nothing, including the clipboard.</li>
<li><code>paste()</code>: insert the clipboard using the append rule and return the whole text. An empty clipboard changes nothing, including the selection. Pasting never empties the clipboard.</li>
</ul>
<h3>How selection changes editing</h3>
<ul>
<li>While a selection is active, the cursor is at its end. <code>append</code> replaces it with the new text; <code>delete</code> removes exactly the selection regardless of count. Both clear it.</li>
<li><code>move</code> clears the selection before moving. Selecting again replaces it. Copy leaves it active.</li>
<li>The clipboard starts empty. Only copy and cut change it. The text on it may be pasted repeatedly.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>start</code> and <code>end</code> are <code>int</code> values with <code>start &lt;= end</code>. Either can be negative or larger than <code>len(text)</code>.</li>
</ul>
<h3>Example</h3>
<pre><code>editor = TextEditor()

editor.append("brown quick fox")    # "brown quick fox"
editor.select(0, 6)                 # "brown "
editor.cut()                        # "quick fox"
editor.move(6)                      # "quick fox"
editor.paste()                      # "quick brown fox"
editor.select(12, 15)               # "fox"
editor.copy()                       # "fox"
editor.append("dog")                # "quick brown dog"</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Undo and redo',
      goal: 'Reverse and reapply changes',
      description: 'A history of every change, with the cursor restored.',
      statement: `
<h3>Your task</h3>
<p>Add undo and redo for text edits. Cursor movement, selection, and copying are not edits.</p>
<pre><code>class TextEditor:
    def undo(self) -&gt; str
    def redo(self) -&gt; str</code></pre>
<h3>What goes into history</h3>
<ul>
<li>Record append, delete, cut, and paste only when they insert or remove characters. Even replacing a selection with identical text is an edit.</li>
<li>A delete at cursor 0 without a selection, a cut without a selection, and a paste with an empty clipboard do not enter history or clear redo.</li>
<li>A new edit clears redo. Undo and redo never change the clipboard.</li>
</ul>
<h3>New methods</h3>
<ul>
<li><code>undo()</code>: restore the text and cursor from immediately before the latest edit that has not been undone. Clear any selection; do not restore a selection removed by that edit. Return the whole text.</li>
<li><code>redo()</code>: restore the text and cursor from immediately after the most recently undone edit. Clear any selection and return the whole text.</li>
<li>If there is nothing to undo or redo, return the text and preserve everything, including cursor and selection. Repeated calls walk through earlier edits or reapply them in their original order.</li>
</ul>

<h3>Example</h3>
<pre><code>editor = TextEditor()

editor.append("hello")     # "hello"
editor.append(" world")    # "hello world"
editor.move(0)             # "hello world"
editor.undo()              # "hello"
editor.append("!")         # "hello!"
editor.redo()              # "hello!"
editor.undo()              # "hello"
editor.redo()              # "hello!"</code></pre>
<p>The first <code>undo</code> puts the cursor back at <code>5</code>, so
<code>"!"</code> goes after <code>"hello"</code>. That new change clears the
redo history, so the first <code>redo</code> changes nothing.</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'Several documents',
      goal: 'Create and switch documents',
      description: 'State per document, and one clipboard shared by all of them.',
      statement: `
<h3>Your task</h3>
<p>Stretch: keep several documents open. Each has its own text, cursor, selection, and undo/redo history.</p>
<pre><code>class TextEditor:
    def create(self, name: str) -&gt; bool
    def switch(self, name: str) -&gt; bool</code></pre>
<h3>New methods</h3>
<ul>
<li><code>create(name)</code>: add an empty document with cursor 0, no selection, and no history. Return <code>True</code>, or <code>False</code> if the name already exists. Do not switch documents.</li>
<li><code>switch(name)</code>: make that document active and return <code>True</code>. Return <code>False</code> for a missing name. Switching to the current document succeeds without changing anything.</li>
</ul>
<h3>Shared and separate state</h3>
<ul>
<li>The initial document is named <code>"main"</code> and starts active. All earlier methods act only on the active document.</li>
<li>Switching preserves each document exactly as it was. Undo affects only the active document.</li>
<li>The clipboard is shared: text copied in one document can be pasted into another. Document names are non-empty strings without spaces.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>name</code> is a non-empty string without spaces.</li>
</ul>
<h3>Example</h3>
<pre><code>editor = TextEditor()

editor.append("hello")      # "hello"
editor.append(" world")     # "hello world"
editor.create("notes")      # True
editor.create("main")       # False
editor.switch("notes")      # True
editor.append("bye")        # "bye"
editor.switch("main")       # True
editor.undo()               # "hello"</code></pre>
<p>The <code>undo</code> reverses <code>" world"</code>, the last change in
<code>"main"</code>, and not the later <code>"bye"</code> in
<code>"notes"</code>.</p>
`,
    },
  ],
  hints: [
    'Every text change here is one operation: replace the characters between two positions with a new string. Typing replaces an empty range. Delete and cut replace a range with nothing.',
    'Choose the range first. It is the selection when one is active, otherwise the cursor for append and paste, or the characters just before the cursor for delete. Then call one private replace method.',
    'Record each change inside that replace method as a position, the removed characters and the inserted characters. Undo is the same record with removed and inserted swapped, and in both directions the cursor lands just after what went in.',
    'Skip the record when nothing was removed and nothing was inserted, so a backspace at position 0 does not leave an undo step that does nothing.',
    'Put the text, cursor, selection and both history stacks on a Document class from level 1. Level 4 is then a dictionary of documents and a pointer to the active one, with the clipboard left on the editor.',
  ],
  editorial: `
<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Edit</td><td>a position, the characters removed there, the characters inserted</td><td>what the text is after me, what edit reverses me</td></tr>
  <tr><td>Document</td><td>text, cursor, selection, the done and undone edits</td><td>every editing call, plus undo and redo</td></tr>
  <tr><td>TextEditor</td><td>documents by name, the active one, the clipboard</td><td>which document a call goes to</td></tr>
</table>
<p>The clipboard is the one piece of state that belongs to the editor and not
to a document. Everything else a level adds lands on Document, which is why it
pays to have that class from level 1.</p>

<h3>One replace step</h3>
<ul>
  <li>append, delete, cut and paste look like four operations. Each one replaces <code>text[start:end]</code> with a string. Only the way start and end are chosen differs.</li>
  <li>Once they share one private method, level 2 is choosing the range from the selection, and level 3 is two lines inside that method: push the edit, clear the redo stack.</li>
  <li>Keeping the cursor at the end of the selection makes the cursor rule free. Before any change the cursor is just after the characters being removed, and after it the cursor is just after the characters inserted. An edit never has to store the cursor.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>def _change(self, start, end, inserted):
    edit = Edit(start, self._text[start:end], inserted)
    if not edit.changes_text():
        return                           # a no-op is not a history step
    self._apply(edit)
    self._done.append(edit)
    self._undone.clear()                 # a new change forgets the redo list


def undo(self):
    if self._done:
        edit = self._done.pop()
        self._apply(edit.reversed())     # removed and inserted swapped
        self._undone.append(edit)</code></pre>

<h3>Common traps</h3>
<ul>
  <li>Saving the text before each change and restoring only the text. The cursor stays where it was, and the next append lands in the wrong place.</li>
  <li>Recording a backspace at position 0 or a paste with an empty clipboard. The next undo then seems to do nothing.</li>
  <li>Letting move or select clear the redo stack. Only a real change does that.</li>
  <li>Ending the selection in copy, so the append after it inserts instead of replacing.</li>
  <li>Keeping one history on the editor, so level 4 undoes a change in the wrong document.</li>
  <li>Putting the clipboard on the document, so text copied in one document cannot be pasted in another.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>An edit is O(n) in the length of the text, because Python strings are immutable and each replace builds a new one. undo and redo cost the same as the edit they reverse.</li>
  <li>History memory is the number of characters changed, not a copy of the text per step, because an edit stores only what it removed and inserted.</li>
  <li>A gap buffer or a rope makes an edit near the cursor cheaper, which is the natural follow-up.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'TextEditor',
        owns: [
          'documents by name',
          'the active document',
          'the shared clipboard'
        ],
        answers: [
          'which document does this call go to',
          'what is on the clipboard'
        ]
      },
      {
        name: 'Document',
        owns: [
          'its text, cursor and selection',
          'the done and undone edits'
        ],
        answers: [
          'which range does this call replace',
          'what was the text before the last change'
        ]
      },
      {
        name: 'Edit',
        owns: [
          'a position',
          'what came out and what went in'
        ],
        answers: [
          'what is the text after me',
          'which edit reverses me'
        ]
      }
    ],
    edges: [
      {
        from: 'TextEditor',
        to: 'Document',
        label: 'owns n'
      },
      {
        from: 'Document',
        to: 'Edit',
        label: 'owns n'
      }
    ],
    flows: {
      append: [
        'TextEditor',
        'Document',
        'Edit'
      ],
      select: [
        'TextEditor',
        'Document'
      ],
      paste: [
        'TextEditor',
        'Document',
        'Edit'
      ],
      undo: [
        'TextEditor',
        'Document',
        'Edit'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('document-editor'),
}
