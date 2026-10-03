import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-key-order.snippet.js?raw'

export const quizKeyOrder: Problem = defineQuiz({
  slug: 'quiz-key-order',
  title: 'Output: object key order',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'object key ordering versus Map ordering',
  topics: ['JavaScript', 'Output quiz', 'Objects'],
  summary:
    'Integer-like keys, negative and zero-padded keys, a Symbol, a Map, and a key deleted and added again.',
  snippet,
  explanation: `
<ul>
  <li>An object lists integer-like keys first, in ascending order, then the other string keys in insertion order. So <code>1 2</code>, then <code>b a -1 01</code>.</li>
  <li><code>'-1'</code> and <code>'01'</code> are not canonical array indices, so they count as ordinary strings.</li>
  <li>Symbol keys are left out of <code>Object.keys</code> and of <code>JSON.stringify</code>. The JSON uses the same order as <code>Object.keys</code>.</li>
  <li>A <code>Map</code> keeps plain insertion order for every key type: <code>b 2 a 1</code>.</li>
  <li>Deleting <code>b</code> and adding it again puts it at the end of the string keys.</li>
</ul>
`,
  hints: [
    'Objects sort one kind of key and keep the rest in insertion order.',
    'Does a Map do the same?',
  ],
})
