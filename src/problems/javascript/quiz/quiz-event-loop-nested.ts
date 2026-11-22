import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-event-loop-nested.snippet.js?raw'

export const quizEventLoopNested: Problem = defineQuiz({
  slug: 'quiz-event-loop-nested',
  title: 'Output: nested tasks and microtasks',
  difficulty: 'Hard',
  budgetMinutes: 15,
  companies: ['hubspot', 'servicenow'],
  category: 'javascript',
  group: 'javascript',
  topic: 'the event loop: microtasks queued inside timers and timers queued inside microtasks',
  topics: ['JavaScript', 'Output quiz', 'Event loop', 'Promises'],
  summary:
    'Timers that queue promises, promises that queue timers, and a chained then. Nine letters to order.',
  snippet,
  explanation: `
<ul>
  <li>Synchronous code first: <code>A</code>, <code>I</code>.</li>
  <li>The microtask queue then holds the first <code>then</code> callback and the <code>queueMicrotask</code> callback, in that order: <code>E</code>, <code>H</code>. When <code>E</code>'s callback returns, its promise settles and queues the chained callback, <code>G</code>. <code>E</code> also schedules timer <code>F</code>, behind <code>B</code> and <code>D</code>.</li>
  <li>Timers run one at a time, and the microtask queue drains after each one. <code>B</code> queues <code>C</code>, which runs before timer <code>D</code>.</li>
  <li>Then <code>D</code>, then <code>F</code>.</li>
</ul>
`,
  hints: [
    'A chained then is queued only when the previous callback finishes.',
    'Microtasks drain after every single timer, not after all of them.',
  ],
})
