import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-call-apply.snippet.js?raw'

export const quizCallApply: Problem = defineQuiz({
  slug: 'quiz-call-apply',
  title: 'Output: call and apply',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'call versus apply, and spreading arguments',
  topics: ['JavaScript', 'Output quiz', 'this and bind', 'Rest and spread'],
  summary:
    'call with a list, apply with an array, call with an array by mistake, and Math.max three ways.',
  snippet,
  explanation: `
<ul>
  <li><code>call</code> takes the arguments one by one and <code>apply</code> takes them as an array. Both set <code>this</code> to <code>ada</code>.</li>
  <li><code>call(ada, ['Hey', '.'])</code> passes the whole array as <code>greeting</code>. The array becomes <code>"Hey,."</code> in the template, and <code>punctuation</code> is <code>undefined</code>, which prints as the word: <code>Hey,., Adaundefined</code>.</li>
  <li><code>Math.max.apply(null, numbers)</code> spreads the array, giving <code>9</code>. <code>Math.max(numbers)</code> tries to turn the array into one number, which gives <code>NaN</code>. Spread syntax gives <code>9</code> again.</li>
  <li><code>Math.max()</code> with no arguments is <code>-Infinity</code>, the identity for max.</li>
</ul>
`,
  hints: [
    'Remember which one takes an array: Apply, Array.',
    'What does an array look like when it is put inside a template string?',
  ],
})
