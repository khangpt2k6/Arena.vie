import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-coercion.snippet.js?raw'

export const quizCoercion: Problem = defineQuiz({
  slug: 'quiz-coercion',
  title: 'Output: typeof and coercion',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'typeof null, NaN, + versus -, and == versus ===',
  topics: ['JavaScript', 'Output quiz', 'Type coercion'],
  summary:
    'typeof null, NaN, string plus number, array plus object, and the == cases interviewers like.',
  snippet,
  explanation: `
<ul>
  <li><code>typeof null</code> is <code>"object"</code>, a bug kept for compatibility. <code>typeof NaN</code> is <code>"number"</code>, and <code>NaN</code> is not equal to itself. Use <code>Number.isNaN</code>.</li>
  <li><code>-</code> only works on numbers, so <code>'5' - 2</code> is <code>3</code>. <code>+</code> concatenates as soon as one side is a string, so <code>'5' + 2</code> is <code>"52"</code>.</li>
  <li><code>+</code> turns objects into primitives first. <code>[]</code> becomes <code>""</code> and <code>{}</code> becomes <code>"[object Object]"</code>. <code>[1, 2]</code> becomes <code>"1,2"</code>, so <code>[1, 2] + [3]</code> is <code>"1,23"</code>.</li>
  <li><code>true + 1</code> is <code>2</code>: <code>true</code> becomes <code>1</code>.</li>
  <li><code>==</code> converts before comparing and <code>===</code> does not, so <code>1 == '1'</code> is true and <code>1 === '1'</code> is false.</li>
  <li><code>null</code> is loosely equal to <code>undefined</code> and nothing else, so <code>null == 0</code> is false. <code>0 == ''</code> is true because <code>''</code> converts to <code>0</code>.</li>
</ul>
`,
  hints: [
    '+ with a string on either side concatenates. - always does arithmetic.',
    'null == x is true for exactly two values of x.',
  ],
})
