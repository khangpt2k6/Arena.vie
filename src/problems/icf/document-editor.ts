import type { Problem, TestCase } from '../types'
import referencePython from './document-editor.reference.py?raw'
import runnerPython from './document-editor.runner.py?raw'
import starterPython from './document-editor.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build a text editor on one class, <code>TextEditor</code>. The requirements
come in four levels. Each level adds methods and rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class TextEditor:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds.</p>

<p class="note">Levels 1 to 3 are the core. Level 4 is stretch: interviewers
usually only talk it through. Code it afterwards for extra practice.</p>

<h3>Text and cursor</h3>
<ul>
  <li>The editor works on a document. A document holds one string, its text. A new document has the text <code>""</code>.</li>
  <li>The cursor is a position between two characters, counted from <code>0</code>. Position <code>0</code> is before the first character and <code>len(text)</code> is after the last one.</li>
  <li>A new document has its cursor at <code>0</code>.</li>
  <li>Every character takes one position, spaces included.</li>
</ul>

<h3>Return values</h3>
<p>No method raises an exception. Each method returns the value named in its
own section.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
<p>Notion asks the history part of this (level 3) as a phone screen question.
<a href="https://prachub.com/coding-questions/design-a-text-editor-with-undo-redo" target="_blank" rel="noreferrer">PracHub</a>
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
<h3>Objective</h3>
<p>Type text at the cursor, move the cursor and delete characters.</p>

<p>This level adds:</p>

<pre><code>class TextEditor:
    def append(self, text: str) -&gt; str
    def move(self, position: int) -&gt; str
    def delete(self, count: int) -&gt; str</code></pre>

<p>A new <code>TextEditor</code> holds one empty document with the cursor at
<code>0</code>. Every method on this level returns the whole text of the
document after the call.</p>

<h3>TextEditor.append(text)</h3>
<p>Insert <code>text</code> at the cursor and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>The characters after the cursor move right to make room. Nothing is overwritten.</li>
  <li>The cursor moves to just after the inserted text.</li>
</ul>

<h3>TextEditor.move(position)</h3>
<p>Move the cursor to <code>position</code> and return the whole text,
unchanged.</p>
<p>Requirements:</p>
<ul>
  <li>A position below <code>0</code> moves the cursor to <code>0</code>.</li>
  <li>A position above <code>len(text)</code> moves the cursor to <code>len(text)</code>.</li>
</ul>

<h3>TextEditor.delete(count)</h3>
<p>Remove up to <code>count</code> characters just before the cursor, the way
backspace does, and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>If fewer than <code>count</code> characters are before the cursor, remove all of them. With the cursor at <code>0</code>, nothing is removed.</li>
  <li>Characters after the cursor are never removed.</li>
  <li>The cursor moves back by the number of characters removed.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>text</code> is a non-empty string. It can contain spaces but no line breaks.</li>
  <li><code>position</code> is an <code>int</code>. It can be negative or larger than <code>len(text)</code>.</li>
  <li><code>count</code> is an <code>int</code> of at least <code>1</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call.</p>
<p><code>append</code> inserts at the cursor, not at the end of the text. After
<code>move</code>, the next <code>append</code> lands at the new position.</p>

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
<h3>Objective</h3>
<p>Select a range of the text, and copy, cut and paste it.</p>

<p>This level adds:</p>

<pre><code>class TextEditor:
    def select(self, start: int, end: int) -&gt; str
    def copy(self) -&gt; str
    def cut(self) -&gt; str
    def paste(self) -&gt; str</code></pre>

<h3>Selection</h3>
<ul>
  <li>A selection is the characters from index <code>start</code> up to, but not including, index <code>end</code>: <code>text[start:end]</code>. It always holds at least one character.</li>
  <li>At most one selection is active at a time. A new document has none.</li>
  <li>While a selection is active, the cursor is at its end.</li>
  <li>The selection ends on the next call to <code>append</code>, <code>delete</code>, <code>move</code>, <code>select</code> or <code>cut</code>, and on a <code>paste</code> when the clipboard is not empty.</li>
  <li><code>copy</code> never ends the selection. A <code>paste</code> with an empty clipboard does not end it either.</li>
</ul>

<h3>Clipboard</h3>
<ul>
  <li>The clipboard holds one string. It starts as <code>""</code>.</li>
  <li>Only <code>copy</code> and <code>cut</code> change the clipboard. Each one replaces its whole content.</li>
  <li><code>paste</code> does not empty the clipboard. The same text can be pasted any number of times.</li>
</ul>

<h3>append, delete and move with a selection</h3>
<ul>
  <li><code>append(text)</code> replaces the selected characters with <code>text</code>. The cursor moves to just after the inserted text.</li>
  <li><code>delete(count)</code> removes exactly the selected characters, whatever <code>count</code> is. The cursor moves to where the selection started.</li>
  <li><code>move(position)</code> ends the selection without changing the text, then moves the cursor as before.</li>
  <li>With no active selection, all three behave exactly as on level 1.</li>
</ul>

<h3>TextEditor.select(start, end)</h3>
<p>Select <code>text[start:end]</code> and return the selected characters.</p>
<p>Requirements:</p>
<ul>
  <li>Clamp <code>start</code> and <code>end</code> into <code>0</code> to <code>len(text)</code> first, the same way <code>move</code> clamps.</li>
  <li>The cursor moves to <code>end</code>.</li>
  <li>Any earlier selection ends. The new one replaces it.</li>
  <li>If <code>start</code> equals <code>end</code> after clamping, no selection is active afterwards. Return <code>""</code>.</li>
  <li>The text does not change.</li>
</ul>

<h3>TextEditor.copy()</h3>
<p>Put the selected characters on the clipboard and return the clipboard.</p>
<p>Requirements:</p>
<ul>
  <li>The selection stays active. The text and the cursor do not change.</li>
  <li>If no selection is active, the clipboard does not change. Return it as it is, which is <code>""</code> if nothing was copied or cut yet.</li>
</ul>

<h3>TextEditor.cut()</h3>
<p>Put the selected characters on the clipboard, remove them from the text,
and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>The cursor moves to where the selection started, and the selection ends.</li>
  <li>If no selection is active, nothing changes, the clipboard included. Return the text.</li>
</ul>

<h3>TextEditor.paste()</h3>
<p>Insert the clipboard at the cursor and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>This works like <code>append(clipboard)</code>. If a selection is active, the clipboard replaces the selected characters. The cursor moves to just after the inserted text.</li>
  <li>If the clipboard is empty, nothing changes and any selection stays active. Return the text.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>start</code> and <code>end</code> are <code>int</code> values with <code>start &lt;= end</code>. Either can be negative or larger than <code>len(text)</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call. <code>select</code> returns
the selected characters and <code>copy</code> returns the clipboard. Every other
method returns the whole text.</p>
<p><code>copy</code> does not end the selection. An <code>append</code> right
after <code>copy</code> replaces the selected characters.</p>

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
<h3>Objective</h3>
<p>Undo and redo changes to the text.</p>

<p>This level adds:</p>

<pre><code>class TextEditor:
    def undo(self) -&gt; str
    def redo(self) -&gt; str</code></pre>

<h3>Changes</h3>
<ul>
  <li>A change is a call to <code>append</code>, <code>delete</code>, <code>cut</code> or <code>paste</code> that removes or inserts at least one character.</li>
  <li>Every <code>append</code> is a change.</li>
  <li>These calls are not changes: <code>delete</code> with no selection and the cursor at <code>0</code>, <code>cut</code> with no selection, and <code>paste</code> with an empty clipboard.</li>
  <li><code>move</code>, <code>select</code> and <code>copy</code> are never changes.</li>
  <li>A call that is not a change is not recorded, and it does not clear the redo history.</li>
</ul>

<h3>History</h3>
<ul>
  <li><code>undo</code> reverses the most recent change that has not been undone. Repeated calls reverse earlier and earlier changes, back to the first one.</li>
  <li><code>redo</code> reapplies the change that was most recently undone. Repeated calls reapply the undone changes in the order they were first made.</li>
  <li>A new change clears the redo history. <code>redo</code> then has nothing to reapply until the next <code>undo</code>.</li>
  <li><code>undo</code> and <code>redo</code> never change the clipboard.</li>
</ul>

<h3>TextEditor.undo()</h3>
<p>Reverse the most recent change and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>The text and the cursor become exactly what they were just before that change ran. The cursor goes back there even if it was moved after the change.</li>
  <li>For a change that replaced or removed a selection, the cursor was at the end of that selection.</li>
  <li>Any active selection ends. A selection that the change removed does not come back.</li>
  <li>If there is no change to reverse, nothing changes: the text, the cursor and any selection stay as they are. Return the text.</li>
</ul>

<h3>TextEditor.redo()</h3>
<p>Reapply the most recently undone change and return the whole text.</p>
<p>Requirements:</p>
<ul>
  <li>The text and the cursor become exactly what they were just after that change first ran.</li>
  <li>Any active selection ends.</li>
  <li>If there is nothing to reapply, nothing changes: the text, the cursor and any selection stay as they are. Return the text.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call.</p>
<p><code>undo</code> restores the cursor as well as the text. An
<code>append</code> right after <code>undo</code> lands where the cursor was
before the undone change, not where <code>move</code> last put it.</p>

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
<h3>Objective</h3>
<p>Keep several documents open and switch between them.</p>

<p>This level adds:</p>

<pre><code>class TextEditor:
    def create(self, name: str) -&gt; bool
    def switch(self, name: str) -&gt; bool</code></pre>

<h3>Documents</h3>
<ul>
  <li>The editor holds any number of documents. Each one has a unique name.</li>
  <li>A new <code>TextEditor</code> starts with one empty document named <code>"main"</code>, and <code>"main"</code> is active.</li>
  <li>Exactly one document is active at a time. Every method from levels 1 to 3 works on the active document only.</li>
  <li>Each document keeps its own text, cursor, selection and history. A call on one document never changes another.</li>
  <li>The clipboard is shared by all documents. Text copied or cut in one document can be pasted into any document.</li>
</ul>

<h3>TextEditor.create(name)</h3>
<p>Add a new empty document called <code>name</code> and return
<code>True</code>.</p>
<p>Requirements:</p>
<ul>
  <li>The new document has the text <code>""</code>, the cursor at <code>0</code>, no selection and no history.</li>
  <li>The active document does not change.</li>
  <li>Return <code>False</code> if a document called <code>name</code> already exists, <code>"main"</code> included. Change nothing.</li>
</ul>

<h3>TextEditor.switch(name)</h3>
<p>Make the document called <code>name</code> the active document and return
<code>True</code>.</p>
<p>Requirements:</p>
<ul>
  <li>The document that was active keeps its text, cursor, selection and history exactly as they are. Switching back to it continues from that state.</li>
  <li>Switching to the document that is already active returns <code>True</code> and changes nothing.</li>
  <li>Return <code>False</code> if no document is called <code>name</code>. The active document does not change.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>name</code> is a non-empty string without spaces.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call.</p>
<p><code>undo</code> works on the history of the active document only. It never
reverses a change made in another document, even when that change is the most
recent one overall.</p>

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
  loadTests: () =>
    import('./document-editor.tests.json').then((module) => module.default as TestCase[]),
}
