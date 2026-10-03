import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-async-throw.snippet.js?raw'

export const quizAsyncThrow: Problem = defineQuiz({
  slug: 'quiz-async-throw',
  title: 'Output: async throw and catch',
  difficulty: 'Hard',
  budgetMinutes: 15,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'async functions that throw, try/catch/finally around await',
  topics: ['JavaScript', 'Output quiz', 'Async', 'Promises'],
  summary:
    'An async function that throws, caught three ways, and the order the handlers run in.',
  snippet,
  explanation: `
<ul>
  <li>An async function never throws to its caller. The <code>throw</code> becomes a rejected promise, so the next line still runs: <code>fails runs</code>, then <code>after fails() true</code>.</li>
  <li><code>main()</code> calls <code>fails()</code> again synchronously, so <code>fails runs</code> prints a second time before <code>sync end</code>.</li>
  <li>Microtasks run in the order they were queued: the <code>catch</code> on <code>p</code>, the <code>then</code> on <code>returns()</code>, and the rest of <code>main</code> after its <code>await</code>.</li>
  <li>Inside <code>main</code>, <code>await</code> on a rejected promise throws at that line, so <code>catch</code> runs, then <code>finally</code>.</li>
  <li><code>main</code> then returns, which resolves its promise and queues the last <code>then</code>: <code>main done</code>.</li>
</ul>
`,
  hints: [
    'A throw inside an async function becomes a rejection. Does the caller\'s next line still run?',
    'All three handlers wait on promises that are already settled. Which was registered first?',
  ],
})
