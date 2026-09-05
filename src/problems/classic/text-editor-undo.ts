import type { Problem, TestCase } from '../types'
import cases from './text-editor-undo.tests.json'
import referencePython from './text-editor-undo.reference.py?raw'
import runnerPython from './text-editor-undo.runner.py?raw'
import starterPython from './text-editor-undo.starter.py?raw'

const description = `
<p>Build a small text editor with typing, backspace, cursor movement, undo and redo. This problem drills the Command pattern: every change is an object that knows how to reverse itself.</p>

<h3>Interface to implement</h3>
<ul>
  <li><code>type(chunk)</code> inserts the string at the cursor. The cursor lands at the end of the inserted text.</li>
  <li><code>delete(count)</code> removes at most <code>count</code> characters immediately before the cursor. If fewer exist, it removes what is there. The cursor moves back to the start of the removed span.</li>
  <li><code>move(position)</code> moves the cursor to an absolute position, clamped between 0 and the length of the text.</li>
  <li><code>undo()</code> reverses the most recent change. With nothing to reverse it does nothing.</li>
  <li><code>redo()</code> replays the change that was just undone. With nothing to replay it does nothing.</li>
  <li><code>text()</code> returns the contents, <code>cursor()</code> returns the cursor position.</li>
</ul>

<h3>History rules</h3>
<ul>
  <li>Only <code>type</code> and <code>delete</code> enter the history. <code>move</code> is not a content change, so it neither enters the history nor clears the redo queue.</li>
  <li>Undo has to restore both the contents and the cursor position to exactly what they were before that change ran.</li>
  <li>After an undo, any new type or delete clears the redo queue completely.</li>
</ul>
`

export const textEditorUndo: Problem = {
  slug: 'text-editor-undo',
  title: 'Text Editor With Undo',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Command', 'History', 'Encapsulation'],
  oopFocus: [
    'Turn an operation into an object',
    'Let each command know how to reverse itself',
    'Separate document data from operation history',
  ],
  summary:
    'Build a small editor with undo and redo using the Command pattern. Each change is an object that can reverse itself.',
  description,
  levels: [
    {
      level: 1,
      title: 'Document and cursor',
      goal: 'Type, backspace, move',
      description:
        'Build the document class holding the contents and the cursor. Watch backspace when there are not enough characters in front of the cursor, and clamp the cursor to a valid range.',
    },
    {
      level: 2,
      title: 'Undo',
      goal: 'Each command reverses itself',
      description:
        'Turn every change into a command object. The delete command has to keep the removed span, otherwise there is no way to paste it back.',
    },
    {
      level: 3,
      title: 'Redo',
      goal: 'Two stacks and the clearing rule',
      description:
        'Add the redo stack. A new change after an undo has to clear the redo queue completely, exactly like every real editor.',
    },
  ],
  hints: [
    'A command needs to remember the cursor position from before it ran. That is the only thing that lets undo restore the cursor correctly.',
    'The delete command must capture the removed string at run time. Reading it back from the document during undo is too late.',
    'Clamp the delete count inside the command constructor using the cursor position. Everything after that gets simpler.',
    'Two stacks are enough. Running a new command pushes onto the done stack and clears the undone stack.',
  ],
  editorial: `
<p>You could implement undo by snapshotting the whole document at each step. It works, but it costs memory proportional to document length times operation count, and it does not scale to larger operations.</p>
<h3>The Command pattern</h3>
<p>The core idea is turning a verb into a noun. Instead of calling an insert function, you build an object representing that particular insertion. The object holds enough to both do and undo, so the history is just a list of those objects.</p>
<h3>Why delete has to keep the removed span</h3>
<p>An insertion is easy to reverse, you only need a position and a length. A deletion is different, the information has left the document, so unless the command kept a copy there is no way to rebuild it.</p>
<h3>Why move stays out of the history</h3>
<p>Nobody expects Ctrl Z to undo an arrow key press. That is a design decision rather than an implementation detail, and the spec states it so you do not have to guess.</p>
<h3>Common traps</h3>
<ul>
  <li>Undo restores the contents but forgets the cursor.</li>
  <li>Forgetting to clear the redo queue on a new change, so redo pastes back something unrelated.</li>
  <li>Deleting more characters than actually sit in front of the cursor.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
