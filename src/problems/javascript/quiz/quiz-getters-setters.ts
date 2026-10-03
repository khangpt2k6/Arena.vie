import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-getters-setters.snippet.js?raw'

export const quizGettersSetters: Problem = defineQuiz({
  slug: 'quiz-getters-setters',
  title: 'Output: getters and setters',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'getters and setters, and what spread and JSON.stringify do with them',
  topics: ['JavaScript', 'Output quiz', 'Objects', 'Property descriptors'],
  summary:
    'A setter that rejects negatives, a getter that counts reads, and what happens when the object is spread or stringified.',
  snippet,
  explanation: `
<ul>
  <li>Assigning to <code>balance</code> runs the setter. <code>-5</code> is rejected with a log. <code>50</code> is stored.</li>
  <li>Reading <code>balance</code> runs the getter, which bumps <code>reads</code> to <code>1</code> and returns <code>50</code>.</li>
  <li>Spread reads every own enumerable property in order: <code>_balance</code>, then <code>reads</code> (still <code>1</code>), then <code>balance</code>, which calls the getter and makes <code>account.reads</code> <code>2</code>. The copy gets plain values, not the getter and setter.</li>
  <li>So <code>copy.reads</code> is <code>1</code>, and <code>copy.balance = -1</code> just stores <code>-1</code>. No setter runs.</li>
  <li><code>JSON.stringify</code> also reads in order. It sees <code>reads</code> as <code>2</code> before the getter bumps it to <code>3</code>.</li>
</ul>
`,
  hints: [
    'Spread and JSON.stringify both read properties, and reading a getter runs it.',
    'Does a spread copy keep the getter, or the value it returned?',
  ],
})
