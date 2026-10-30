import type { Problem, TestCase } from '../types'
import referencePython from './text-editor-undo.reference.py?raw'
import runnerPython from './text-editor-undo.runner.py?raw'
import starterPython from './text-editor-undo.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a text editor that supports typing, backspace, cursor movement,
undo and redo. The editor holds one document and one cursor position.</p>

<p>Implement the following class:</p>

<pre><code>class TextEditor:
    def __init__(self)
    def type(self, chunk) -&gt; str
    def delete(self, count) -&gt; str
    def move(self, position) -&gt; str
    def undo(self) -&gt; str
    def redo(self) -&gt; str
    def text(self) -&gt; str
    def cursor(self) -&gt; int</code></pre>

<h3>Document and cursor</h3>
<p>The document is one string. A new editor has an empty document and the
cursor at <code>0</code>.</p>
<p>The <strong>cursor</strong> is a position between characters, counted from <code>0</code>.
Position <code>0</code> is before the first character and
<code>len(text)</code> is after the last one.</p>

<h3>History</h3>
<ul>
  <li>Every call to <code>type</code> or <code>delete</code> is recorded as one <strong>change</strong>, even when it changes nothing. <code>type("")</code> and <code>delete(0)</code> are changes, and each one takes one <code>undo</code> to reverse.</li>
  <li><code>move</code> is not a change. It is not recorded and it does not affect the redo list.</li>
  <li><code>undo</code> reverses the most recent change that has not been undone.</li>
  <li><code>redo</code> applies again the change that was most recently undone.</li>
  <li>A <code>type</code> or <code>delete</code> after an <code>undo</code> clears the redo list.</li>
</ul>

<h3>TextEditor.type(chunk)</h3>
<p>Insert <code>chunk</code> at the cursor and return the text.</p>
<p>Requirements:</p>
<ul>
  <li>The cursor moves to just after the inserted text.</li>
  <li><code>chunk</code> can contain spaces and can be empty.</li>
</ul>

<h3>TextEditor.delete(count)</h3>
<p>Remove up to <code>count</code> characters before the cursor, like
backspace, and return the text.</p>
<p>Requirements:</p>
<ul>
  <li>If fewer than <code>count</code> characters are before the cursor, remove all of them. Deleting never goes past the start of the document.</li>
  <li>Characters after the cursor are not removed.</li>
  <li>The cursor moves back by the number of characters removed.</li>
</ul>

<h3>TextEditor.move(position)</h3>
<p>Move the cursor to <code>position</code> and return the text unchanged.</p>
<p>Requirements:</p>
<ul>
  <li>A position below <code>0</code> moves the cursor to <code>0</code>.</li>
  <li>A position above <code>len(text)</code> moves the cursor to <code>len(text)</code>.</li>
</ul>

<h3>TextEditor.undo()</h3>
<p>Reverse the most recent change and return the text.</p>
<p>Requirements:</p>
<ul>
  <li>The text and the cursor become exactly what they were just before that change ran. This holds even if the cursor was moved after the change.</li>
  <li>If there is no change to undo, change nothing, including the cursor.</li>
</ul>

<h3>TextEditor.redo()</h3>
<p>Apply the most recently undone change again and return the text.</p>
<p>Requirements:</p>
<ul>
  <li>The text and the cursor become exactly what they were just after that change first ran.</li>
  <li>The redone change can be undone again.</li>
  <li>If there is no change to redo, change nothing, including the cursor.</li>
</ul>

<h3>TextEditor.text() and TextEditor.cursor()</h3>
<ul>
  <li><code>text()</code> returns the whole document.</li>
  <li><code>cursor()</code> returns the cursor position.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>chunk</code> is a string with no line breaks.</li>
  <li><code>count</code> is an int, <code>0</code> or more.</li>
  <li><code>position</code> is an int. It can be negative or larger than the document.</li>
</ul>

<h3>Important</h3>
<ul>
  <li>The tests check the text and the cursor position after every <code>type</code>, <code>delete</code>, <code>move</code>, <code>undo</code> and <code>redo</code>.</li>
  <li>No method raises.</li>
  <li><code>undo</code> must restore the cursor as well as the text. If only the text is restored, the result is wrong, and the next <code>type</code> inserts at the wrong place.</li>
</ul>

<h3>Example</h3>
<pre><code>editor = TextEditor()

editor.type("hello")   # "hello", cursor 5
editor.delete(2)       # "hel", cursor 3
editor.move(0)         # "hel", cursor 0
editor.undo()          # "hello", cursor 5 (back to where it was before the delete)
editor.redo()          # "hel", cursor 3
editor.text()          # "hel"
editor.cursor()        # 3</code></pre>
`

const source = `
<p>Notion asks a close relative as a phone screen question: a text document
with insert, delete, undo and redo
(<a href="https://prachub.com/coding-questions/design-a-text-editor-with-undo-redo" target="_blank" rel="noreferrer">PracHub</a>,
August 2025, and 18 reports on
<a href="https://www.interviewdb.io/question/notion/text-document" target="_blank" rel="noreferrer">InterviewDB</a>
through September 2026). In Notion's version edits only happen at the end
of the text, and an edit that changes nothing is not recorded, which is
different from the rule here. Full time loops.</p>
`

export const textEditorUndo: Problem = {
  slug: 'text-editor-undo',
  title: 'Text Editor With Undo',
  difficulty: 'Medium',
  companies: ['notion'],
  budgetMinutes: 30,
  category: 'classic',
  group: 'state',
  topics: ['History', 'Encapsulation', 'Command'],
  oopFocus: [
    'Model a change as data instead of a special case',
    'Make undo and redo mirror images of one mutator',
    'Know when splitting into more classes earns its keep',
  ],
  summary:
    'Build a small editor with undo and redo. Every change is stored as a replaced span, so undo is the same change applied backwards.',
  source,
  description,
  levels: [],
  hints: [
    'Typing and deleting are the same operation underneath: replace a span of the document with a different string. Typing replaces nothing with something, deleting replaces something with nothing.',
    'So an edit is three things: the position it happened at, the text that was there before, and the text that is there now. Nothing else needs storing.',
    'Undo is that same triple applied with before and after swapped. Write one private mutator and both directions go through it.',
    'Clamp the delete count against the cursor before you slice. Doing it afterwards means you have already read a slice with a negative start.',
    'Two stacks are enough. A new edit pushes onto the done stack and clears the undone stack.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is moving the cursor undoable?</strong> No. Only content changes go into history, which is the first modelling decision.</li>
  <li><strong>What happens to redo after a new edit?</strong> It is cleared. Ask, because keeping it produces a history tree, not a stack.</li>
  <li><strong>Does delete work backwards from the cursor?</strong> Yes, like backspace, and it clamps at the start of the document.</li>
  <li><strong>Is undo on an empty history an error?</strong> No, it is a no-op that returns the current text.</li>
  <li><strong>Do consecutive keystrokes merge into one undo step?</strong> Not here. Every real editor does merge, and saying so is worth a point.</li>
  <li><strong>Is history bounded?</strong> Not here. In production it is, and the bound interacts with memory per edit.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>The statement asks for one class and the judge calls nothing else, so one class is what to write. About forty lines clears every case.</li>
  <li>The idea that carries it is not a class, it is a representation. Typing and deleting look like opposites, but both replace a span of the document with a different string. Typing puts something in and takes nothing out, deleting does the reverse.</li>
  <li>Once a change is stored as data rather than handled as a branch, undo stops being new logic. It is the same change with two fields swapped.</li>
  <li>The alternative, snapshotting the whole document per keystroke, is simpler still and costs memory proportional to the document on every edit. Say both and pick.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Thing</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>TextEditor</td><td>the text, the cursor, a done stack and an undone stack</td><td>every method in the statement</td></tr>
  <tr><td>an edit, stored as a tuple</td><td>a position, the text before, the text after</td><td>what changed, and therefore how to take it back</td></tr>
</table>
<p>The edit is a value, not an object with behaviour. It carries no methods because there is only one thing anybody does with it, and the editor is the one doing it. Reaching for a class here spends time you need later.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the state first: a string, an integer cursor, two lists. If any of the four is missing, some method below will not be writable.</li>
  <li>Find the operation the two mutating methods share. Replacing a span covers insert and delete both, so write that one private method and let nothing else touch the string.</li>
  <li>For each method ask what has to be remembered to reverse it. Once the answer is the same triple for both, the history is a list of triples.</li>
  <li>Check the cursor separately from the text. Restoring the text and leaving the caret somewhere else passes a careless test and fails a careful one.</li>
  <li>Check the symmetry: undo pops from done and pushes to undone, redo is the mirror. If they are not mirror images, something is in the wrong place.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def _splice(self, position, old, new):
    """Swap one span of the document and leave the caret after the new text."""
    self._text = self._text[:position] + new + self._text[position + len(old):]
    self._cursor = position + len(new)

def type(self, chunk):
    return self._record(self._cursor, "", chunk)          # nothing out, chunk in

def delete(self, count):
    count = max(0, min(int(count), self._cursor))         # clamp before slicing
    start = self._cursor - count
    return self._record(start, self._text[start:self._cursor], "")

def undo(self):
    if self._done:
        edit = self._done.pop()
        position, before, after = edit
        self._splice(position, after, before)             # swapped, and that is the whole trick
        self._undone.append(edit)
    return self._text</code></pre>
<ul>
  <li><code>_splice</code> leaving the caret after the new text is what makes the cursor come out right for free. Undoing a type puts nothing in, so the caret lands on the position, which is where it started. Undoing a delete puts the removed text back, so the caret lands at the far end of it, which is also where it started. The history stores no cursor field at all.</li>
  <li>The clamp lives in <code>delete</code>, ahead of the slice. Moving it after means <code>self._text[start:...]</code> has already been read with a negative <code>start</code>.</li>
  <li><code>_record</code> is the one place that pushes to done and clears undone, which is why the redo rule cannot go missing on some path.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>type</code> and <code>delete</code>: O(n) in the document length, because Python strings are immutable and every edit rebuilds. A gap buffer or a rope makes it O(1) amortised near the cursor.</li>
  <li><code>undo</code> and <code>redo</code>: O(n) for the same reason, plus O(1) stack work.</li>
  <li><code>move</code>, <code>text</code> and <code>cursor</code>: O(1).</li>
  <li>Memory: O(k) per edit, where k is the length of the text that went in or came out. Compare that with O(n) per edit for whole document snapshots.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Forgetting to clear the redo stack after a new edit, which lets a user redo into a branch that no longer exists.</li>
  <li>Recording cursor moves in history, so undo walks the caret instead of the text.</li>
  <li>Restoring the text on undo but not the cursor.</li>
  <li>Not clamping the delete count at the start of the document, which produces a negative slice index and a silently wrong result.</li>
  <li>Writing separate undo paths for type and delete. Two paths is two places for the redo rule to go missing.</li>
</ul>

<h3>When to split this into commands</h3>
<p>The version above is what to write in a forty five minute screen. The split below is what to describe when the interviewer adds a second kind of change, and knowing which of the two the moment calls for is most of the skill.</p>
<ul>
  <li>An operation that must be reversible is a <strong>Command</strong>: an object that knows how to apply itself and how to take itself back. It pays off once there are more operations than the two here, or once one of them needs state that a triple cannot hold.</li>
  <li>A separate <code>Document</code> then owns the text and the cursor and knows nothing about undo. That is what lets the same document be driven by a command stack, a script, or a network stream without change.</li>
  <li>The delete command has to capture the removed text inside <code>apply</code> rather than in its constructor. A command built now and applied later would otherwise store the wrong text. That subtlety is part of the price of the split.</li>
</ul>
<pre><code>class Command:
    def apply(self, document): raise NotImplementedError
    def revert(self, document): raise NotImplementedError


class DeleteCommand(Command):
    def apply(self, document):
        self._removed = document.remove(self.start, self._count)   # captured here, not earlier
        document.cursor = self.start

    def revert(self, document):
        document.insert(self.start, self._removed)
        document.cursor = self._cursor_before


class TextEditor:
    def _run(self, command):
        command.apply(self._document)
        self._done.append(command)
        self._undone.clear()
        return self.text()</code></pre>
<p>Five classes where one passes is a cost, and it is worth paying only when you can name the change that is coming. Say that out loud rather than building it up front.</p>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Coalescing.</strong> Merging consecutive typing into one undo step needs a rule about boundaries or time, plus a way to extend the edit on top of the done stack instead of pushing a new one.</li>
  <li><strong>Bounded history.</strong> Dropping the oldest edit is easy here because edits do not depend on each other. Say why that independence is what makes it safe.</li>
  <li><strong>Macros.</strong> Grouping several edits into one undo step is where the command split starts to pay, because a command can hold a list of commands.</li>
  <li><strong>Persistence.</strong> Serialising the edit list gives you a replayable log, which is how collaborative editors start. A list of triples serialises with no work at all.</li>
  <li><strong>Concurrent editing.</strong> Two users editing the same span is where operational transforms or CRDTs replace a simple stack.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./text-editor-undo.tests.json').then((module) => module.default as TestCase[]),
}
