import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-event-loop-basics.snippet.js?raw'

export const quizEventLoopBasics: Problem = defineQuiz({
  slug: 'quiz-event-loop-basics',
  title: 'Output: sync, microtask, macrotask',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot', 'servicenow'],
  category: 'javascript',
  group: 'javascript',
  topic: 'the event loop: synchronous code, microtasks and timers',
  topics: ['JavaScript', 'Output quiz', 'Event loop', 'Promises'],
  summary:
    'console.log, setTimeout 0, Promise.then and queueMicrotask in one script. Which order?',
  snippet,
  explanation: `
<ul>
  <li>Synchronous code runs to the end first: <code>start</code>, then <code>end</code>.</li>
  <li>Then the microtask queue drains, in the order jobs were queued. The <code>then</code> callback was queued first, <code>queueMicrotask</code> second.</li>
  <li>Timers are macrotasks. One runs only after the microtask queue is empty, so <code>setTimeout(..., 0)</code> comes last. Zero means "as soon as possible", not "now".</li>
</ul>
`,
  hints: [
    'Three queues to think about: the current script, microtasks, and timers.',
  ],
})
