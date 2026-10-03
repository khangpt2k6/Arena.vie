import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-spread-rest.snippet.js?raw'

export const quizSpreadRest: Problem = defineQuiz({
  slug: 'quiz-spread-rest',
  title: 'Output: spread, rest and shallow copies',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'spread and rest, and shallow copy mutation',
  topics: ['JavaScript', 'Output quiz', 'Rest and spread'],
  summary:
    'Copy an object and an array with spread, mutate the copies, and see which changes reach the original.',
  snippet,
  explanation: `
<ul>
  <li>Spread copies one level. <code>copy.name = 'Lin'</code> replaces a string on the copy only, so the original keeps <code>Ada</code>.</li>
  <li><code>copy.tags</code> is the same array as <code>original.tags</code>. Pushing to it changes both: <code>math,code</code>.</li>
  <li><code>copy.address = {...}</code> reassigns the copy's property. The original still points at London.</li>
  <li>Array spread is shallow too. <code>listCopy[0] = 100</code> touches the copy only. The inner array is shared, so the push shows up in <code>list</code>.</li>
  <li>Rest collects the arguments after the named ones. <code>collect(1, 2, 3)</code> has two left over, and spreading <code>'abc'</code> passes three characters, two of them left over.</li>
  <li>In an object literal, later keys win but keep the position where the key first appeared: <code>{"a":1,"b":3,"c":5}</code>.</li>
</ul>
`,
  hints: [
    'Spread copies references to nested objects, not the objects themselves.',
    'Is copy.address = ... a mutation of the shared object or a new assignment?',
  ],
})
