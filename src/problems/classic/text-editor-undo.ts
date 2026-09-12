import type { Problem, TestCase } from '../types'
import referencePython from './text-editor-undo.reference.py?raw'
import runnerPython from './text-editor-undo.runner.py?raw'
import starterPython from './text-editor-undo.starter.py?raw'

const description = `
<p>Design a text editor with typing, backspace, cursor movement, undo and redo. It holds one document and one cursor position.</p>

<p>Implement the <code>TextEditor</code> class:</p>
<pre><code>TextEditor()
def type(self, chunk: str) -> str
def delete(self, count: int) -> str
def move(self, position: int) -> str
def undo(self) -> str
def redo(self) -> str
def text(self) -> str
def cursor(self) -> int</code></pre>
<ul>
  <li><code>type(chunk)</code> inserts the chunk at the cursor and returns the resulting text. The cursor ends up after what was inserted.</li>
  <li><code>delete(count)</code> removes up to <code>count</code> characters before the cursor, as backspace does, and returns the resulting text. It stops at the start of the document rather than going past it.</li>
  <li><code>move(position)</code> moves the cursor to an absolute position, clamped to <code>0..len(text)</code>, and returns the text unchanged.</li>
  <li><code>undo()</code> reverses the most recent change and returns the resulting text. With nothing to reverse it changes nothing.</li>
  <li><code>redo()</code> replays the change that was most recently undone and returns the resulting text. With nothing to replay it changes nothing.</li>
  <li><code>text()</code> returns the whole document, and <code>cursor()</code> returns the cursor position.</li>
</ul>

<h3>History</h3>
<ul>
  <li>Only <code>type</code> and <code>delete</code> enter the history. <code>move</code> is not a content change, so it neither enters the history nor clears the redo queue.</li>
  <li>Undo restores the contents and the cursor to exactly what they were before that change ran.</li>
  <li>A <code>type</code> or <code>delete</code> after an undo clears the redo queue.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>The document is one <code>str</code>. Positions and counts are <code>int</code>, measured in characters from <code>0</code>.</li>
  <li>No method raises.</li>
  <li>Every mutating method returns the text as it stands after the change. <code>text()</code> and <code>cursor()</code> are how the judge reads the state.</li>
</ul>
`

export const textEditorUndo: Problem = {
  slug: 'text-editor-undo',
  title: 'Text Editor With Undo',
  difficulty: 'Medium',
  category: 'classic',
  group: 'state',
  topics: ['Command', 'History', 'Encapsulation'],
  oopFocus: [
    'Turn an operation into an object',
    'Let each command know how to reverse itself',
    'Separate document data from operation history',
  ],
  summary:
    'Build a small editor with undo and redo using the Command pattern. Each change is an object that can reverse itself.',
  description,
  levels: [],
  hints: [
    'A command needs to remember the cursor position from before it ran. That is the only thing that lets undo restore the cursor correctly.',
    'The delete command must capture the removed string at run time. Reading it back from the document during undo is too late.',
    'Clamp the delete count inside the command constructor using the cursor position. Everything after that gets simpler.',
    'Two stacks are enough. Running a new command pushes onto the done stack and clears the undone stack.',
  ],
  editorial: `
<h3>One class passes, and that is fine</h3>
<ul>
  <li>The statement asks for <code>TextEditor</code> and the judge calls nothing else. A single class of about forty five lines clears every case, and in a forty five minute screen that is the answer to write.</li>
  <li>Store a change as the position it happened at, the text that went in, and the text that came out. Undo is the same triple applied with those two swapped, so there is one mutator rather than an apply and a revert.</li>
  <li>The solution below is not that. It is the decomposition the follow-up walks you into, and it is here because the split is the part worth learning, not because the problem demands five classes.</li>
  <li>Knowing when the shorter version is the right call is part of the skill. Reach for the split when a second kind of change is coming, and say so rather than building it up front.</li>
</ul>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is moving the cursor undoable?</strong> No. Only content changes go into history, which is the first modelling decision.</li>
  <li><strong>What happens to redo after a new edit?</strong> It is cleared. Ask, because keeping it produces a history tree, not a stack.</li>
  <li><strong>Does delete work backwards from the cursor?</strong> Yes, like backspace, and it clamps at the start of the document.</li>
  <li><strong>Is undo on an empty history an error?</strong> No, it is a no-op that returns the current text.</li>
  <li><strong>Do consecutive keystrokes merge into one undo step?</strong> Not here. Every real editor does merge, and saying so is worth a point.</li>
  <li><strong>Is history bounded?</strong> Not here. In production it is, and the bound interacts with memory per command.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>An operation that must be reversible is a <strong>Command</strong>: an object that knows how to apply itself and how to take itself back.</li>
  <li>The alternative, snapshotting the whole document per keystroke, is simpler and costs memory proportional to the document on every edit. Say both and pick.</li>
  <li>Undo and redo are then two stacks of the same objects, and the Memento pattern shows up inside the delete command, which must remember the text it removed.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Document</td><td>the text and the cursor</td><td>insert here, remove this span, clamp a position</td></tr>
  <tr><td>Command (contract)</td><td>nothing</td><td>apply and revert</td></tr>
  <tr><td>TypeCommand</td><td>the chunk and the cursor before</td><td>insert on apply, remove the same span on revert</td></tr>
  <tr><td>DeleteCommand</td><td>the cursor before, the count, and the removed text</td><td>remove on apply, put the removed text back on revert</td></tr>
  <tr><td>TextEditor</td><td>the document and two stacks</td><td>run a command, walk history</td></tr>
</table>
<p>Document knows nothing about undo. That is what lets the same document be driven by a command stack, a script, or a network stream without change.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Separate the thing being changed from the record of changes. Two objects, and neither imports the other's concerns.</li>
  <li>For each operation ask what has to be remembered to reverse it. Typing needs the position and the length. Deleting needs the text itself.</li>
  <li>Realise that delete cannot capture its own data at construction, because the document may change before apply. Capture it inside apply.</li>
  <li>Write a single private run method so every command goes through one place that pushes to done and clears undone.</li>
  <li>Check the symmetry: redo is apply plus push to done, undo is revert plus push to undone. If they are not mirror images, something is in the wrong class.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def _run(self, command):
    command.apply(self._document)
    self._done.append(command)
    self._undone.clear()          # a new edit invalidates the redo branch
    return self.text()

class DeleteCommand(Command):
    def apply(self, document):
        self.removed = document.remove(self.start, self.count)   # captured here
        document.cursor = self.start

    def revert(self, document):
        document.insert(self.start, self.removed)
        document.cursor = self.cursor_before</code></pre>
<ul>
  <li>Capturing <code>removed</code> during apply and not during construction is the subtle part. A command built now and applied later would otherwise store the wrong text.</li>
  <li>Both commands restore the cursor as well as the text, because a user who undoes expects the caret back where it was.</li>
  <li><code>self._undone.clear()</code> in one place is why the redo rule cannot be forgotten on some path.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>type</code> and <code>delete</code>: O(n) in the document length, because Python strings are immutable and every edit rebuilds. A gap buffer or a rope makes it O(1) amortised near the cursor.</li>
  <li><code>undo</code> and <code>redo</code>: O(n) for the same reason, plus O(1) stack work.</li>
  <li>Memory: O(1) per type command beyond the chunk, and O(k) per delete command for the text it saved. Compare that with O(n) per edit for whole document snapshots.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Forgetting to clear the redo stack after a new edit, which lets a user redo into a branch that no longer exists.</li>
  <li>Recording cursor moves in history, so undo walks the caret instead of the text.</li>
  <li>Capturing the deleted text at construction rather than at apply.</li>
  <li>Not clamping the delete count at the start of the document, which produces a negative slice index and a silently wrong result.</li>
  <li>Putting undo state inside Document, which couples the data to one particular history policy.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Coalescing.</strong> Merging consecutive typing into one undo step needs a merge method on the command and a time or boundary rule.</li>
  <li><strong>Bounded history.</strong> Dropping the oldest command is easy. Making that safe means commands must be independent of each other, which they are here.</li>
  <li><strong>Macros.</strong> A command that holds a list of commands and applies them in order, reverting in reverse, is Composite over Command.</li>
  <li><strong>Persistence.</strong> Serialising commands gives you a replayable edit log, which is how collaborative editors start.</li>
  <li><strong>Concurrent editing.</strong> Two users editing the same span is where operational transforms or CRDTs replace a simple stack.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'TextEditor',
        owns: [
          'the document',
          'an undo stack and a redo stack',
          'the cursor'
        ],
        answers: [
          'what happens when you undo'
        ]
      },
      {
        name: 'Command',
        owns: [
          'enough to put itself back'
        ],
        answers: [
          'apply me',
          'revert me'
        ]
      },
      {
        name: 'TypeCommand',
        owns: [
          'where it typed and what'
        ],
        answers: [
          'remove exactly what I inserted'
        ]
      },
      {
        name: 'DeleteCommand',
        owns: [
          'where it deleted and the text it took'
        ],
        answers: [
          'put back exactly what I removed'
        ]
      },
      {
        name: 'Document',
        owns: [
          'the text, and nothing else'
        ],
        answers: [
          'what does the text look like now'
        ]
      }
    ],
    edges: [
      {
        from: 'TextEditor',
        to: 'Command',
        label: 'two stacks of'
      },
      {
        from: 'Command',
        to: 'TypeCommand',
        label: 'implemented by'
      },
      {
        from: 'Command',
        to: 'DeleteCommand',
        label: 'implemented by'
      },
      {
        from: 'Command',
        to: 'Document',
        label: 'edits'
      },
      {
        from: 'TextEditor',
        to: 'Document',
        label: 'owns 1'
      }
    ],
    flows: {
      type: [
        'TextEditor',
        'Command',
        'TypeCommand'
      ],
      delete: [
        'TextEditor',
        'Command',
        'DeleteCommand'
      ],
      undo: [
        'TextEditor',
        'Command',
        'Document'
      ],
      redo: [
        'TextEditor',
        'Command',
        'Document'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./text-editor-undo.tests.json').then((module) => module.default as TestCase[]),
}
