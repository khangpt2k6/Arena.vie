import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-var-let-tdz.snippet.js?raw'

export const quizVarLetTdz: Problem = defineQuiz({
  slug: 'quiz-var-let-tdz',
  title: 'Output: var, let and the TDZ',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'var, let and const hoisting, and the temporal dead zone',
  topics: ['JavaScript', 'Output quiz', 'Hoisting'],
  summary:
    'Read a var before its line, a let inside its dead zone, and typeof on a name that does not exist.',
  snippet,
  explanation: `
<ul>
  <li><code>var a</code> is hoisted to the top of the scope and starts as <code>undefined</code>. The first log prints <code>undefined</code>, the second prints <code>1</code>.</li>
  <li><code>let b</code> is hoisted too, but it stays in the temporal dead zone (TDZ) until its declaration runs. Reading it there throws a <code>ReferenceError</code>.</li>
  <li><code>typeof</code> on a name that was never declared returns <code>"undefined"</code> and does not throw.</li>
  <li><code>typeof</code> does not protect you inside the TDZ. <code>d</code> is declared further down with <code>const</code>, so <code>typeof d</code> throws a <code>ReferenceError</code>.</li>
</ul>
`,
  hints: [
    'All three declarations are hoisted. Only var is initialised when it is hoisted.',
    'typeof is safe for a name that does not exist at all. Is d one of those?',
  ],
})
