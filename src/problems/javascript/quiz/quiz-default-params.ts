import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-default-params.snippet.js?raw'

export const quizDefaultParams: Problem = defineQuiz({
  slug: 'quiz-default-params',
  title: 'Output: default parameters',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'default parameters and destructuring defaults',
  topics: ['JavaScript', 'Output quiz', 'Default parameters'],
  summary:
    'Defaults that read earlier parameters, null versus undefined, a default with a side effect, and function.length.',
  snippet,
  explanation: `
<ul>
  <li>A default applies only when the argument is <code>undefined</code>, whether it is missing or passed explicitly. <code>null</code> and <code>0</code> are real values, so <code>name</code> keeps them: <code>"Hello, null"</code> and <code>"Hello, 0"</code>.</li>
  <li>A later default can read an earlier parameter, which is how <code>greeting</code> uses <code>name</code>.</li>
  <li>A default expression runs on every call that needs it, and only then. <code>stamp(10)</code> skips <code>++calls</code>, so the calls print <code>1 10 2</code>.</li>
  <li><code>length</code> counts the parameters before the first one with a default. Both functions start with a default, so both report <code>0</code>.</li>
  <li><code>= {}</code> covers a call with no argument at all. Inside, <code>size: 0</code> is kept, because only <code>undefined</code> triggers a default.</li>
</ul>
`,
  hints: [
    'Which values trigger a default: undefined, null, 0, an empty string?',
    'function.length stops counting at the first parameter with a default.',
  ],
})
