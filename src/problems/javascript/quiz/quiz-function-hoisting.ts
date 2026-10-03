import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-function-hoisting.snippet.js?raw'

export const quizFunctionHoisting: Problem = defineQuiz({
  slug: 'quiz-function-hoisting',
  title: 'Output: function hoisting',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'function declarations versus function expressions',
  topics: ['JavaScript', 'Output quiz', 'Hoisting'],
  summary:
    'Two declarations with one name, a var holding a function expression, and an arrow called too early.',
  snippet,
  explanation: `
<ul>
  <li>A function declaration is hoisted with its body, so <code>greet</code> is a function before its line runs.</li>
  <li>Two declarations with the same name are both hoisted, and the later one wins. <code>greet()</code> returns <code>"second"</code> even on line 3.</li>
  <li><code>var shout = function () {}</code> hoists only the variable. Until the assignment runs, <code>shout</code> is <code>undefined</code>.</li>
  <li><code>wave</code> exists but is still <code>undefined</code> when it is called. Calling <code>undefined</code> is a <code>TypeError</code>, not a <code>ReferenceError</code>.</li>
  <li>After the assignment, <code>wave()</code> returns <code>"hi"</code>.</li>
</ul>
`,
  hints: [
    'Hoisting moves a function declaration with its body, and a var without its value.',
    'Is calling something that is undefined a ReferenceError or a TypeError?',
  ],
})
