import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-async-await-order.snippet.js?raw'

export const quizAsyncAwaitOrder: Problem = defineQuiz({
  slug: 'quiz-async-await-order',
  title: 'Output: async and await ordering',
  difficulty: 'Hard',
  budgetMinutes: 15,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'async functions, await and the promise executor',
  topics: ['JavaScript', 'Output quiz', 'Event loop', 'Async'],
  summary:
    'An async function awaiting another, a promise executor, a then and a timer. Which runs synchronously?',
  snippet,
  explanation: `
<ul>
  <li>An async function runs synchronously until its first <code>await</code>. <code>first start</code> prints, then <code>second</code> runs its whole body synchronously too.</li>
  <li>A promise executor runs synchronously inside <code>new Promise</code>: <code>executor</code>. Then <code>script end</code>.</li>
  <li><code>await second()</code> waits on a promise that is already resolved, so the rest of <code>first</code> is queued as a microtask at that moment. That is before the later <code>then</code> was even registered, so <code>first end</code> comes before <code>then</code>.</li>
  <li>The timer is a macrotask, so <code>timeout</code> is last.</li>
</ul>
`,
  hints: [
    'Which parts of an async function and of new Promise run before the next line of the script?',
    'When is the code after an await queued, and is that before or after the then below it?',
  ],
})
