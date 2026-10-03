import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-prototype-chain.snippet.js?raw'

export const quizPrototypeChain: Problem = defineQuiz({
  slug: 'quiz-prototype-chain',
  title: 'Output: prototype lookup and shadowing',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'prototype chain lookup, shadowing and replacing a prototype',
  topics: ['JavaScript', 'Output quiz', 'Prototypes'],
  summary:
    'Change a prototype property, shadow it, delete the shadow, then replace the whole prototype object.',
  snippet,
  explanation: `
<ul>
  <li>A property read looks at the object first, then up the prototype chain. <code>cat</code> has no own <code>sound</code>, so it finds <code>generic</code>. <code>dog</code> has its own <code>woof</code>, which shadows the prototype.</li>
  <li>Changing <code>Animal.prototype.sound</code> is seen by every instance without its own copy: <code>cat</code> now says <code>loud</code>, <code>dog</code> still says <code>woof</code>.</li>
  <li><code>delete dog.sound</code> removes the own property, so the lookup reaches the prototype again: <code>loud</code>.</li>
  <li><code>hasOwnProperty</code> checks the object only. <code>in</code> walks the chain. So <code>false true</code>.</li>
  <li>Assigning a new object to <code>Animal.prototype</code> does not touch existing instances. <code>cat</code> still links to the old prototype. Only objects created afterwards get the new one, so <code>Cow</code> prints <code>replaced</code>.</li>
</ul>
`,
  hints: [
    'An instance links to the prototype object that existed when it was created.',
    'delete removes an own property only.',
  ],
})
