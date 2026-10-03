import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-closures-in-loops.snippet.js?raw'

export const quizClosuresInLoops: Problem = defineQuiz({
  slug: 'quiz-closures-in-loops',
  title: 'Output: closures in loops',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'closures in loops: var versus let with setTimeout',
  topics: ['JavaScript', 'Output quiz', 'Closures', 'Timers'],
  summary:
    'The classic: three timers in a var loop, three in a let loop, and an IIFE that captures the value.',
  snippet,
  explanation: `
<ul>
  <li>The timers wait, so the synchronous log comes first. Both <code>var</code> loops leave their counter at <code>3</code>, and a <code>var</code> is visible after the loop: <code>loops done 3 3</code>.</li>
  <li>A <code>var</code> loop has one binding of <code>i</code>, shared by every callback. When the timers run it is <code>3</code>, three times.</li>
  <li>A <code>let</code> loop creates a fresh binding of <code>j</code> for each iteration, so each callback keeps its own value: <code>0</code>, <code>1</code>, <code>2</code>.</li>
  <li>The IIFE passes the current value of <code>k</code> in as a parameter, which is a new binding per call. That is the pre-<code>let</code> fix.</li>
  <li>Timers with the same delay run in the order they were scheduled.</li>
</ul>
`,
  hints: [
    'How many bindings of i exist, and what is its value when the first timer fires?',
    'let in a for loop gets a new binding every iteration.',
  ],
})
