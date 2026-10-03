import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-this-binding.snippet.js?raw'

export const quizThisBinding: Problem = defineQuiz({
  slug: 'quiz-this-binding',
  title: 'Output: this in methods, arrows and bind',
  difficulty: 'Medium',
  budgetMinutes: 10,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'this: method calls, detached methods, arrow functions and bind',
  topics: ['JavaScript', 'Output quiz', 'this and bind'],
  summary:
    'One object, one method called five different ways, and an arrow function that has no this of its own.',
  snippet,
  explanation: `
<ul>
  <li><code>user.regular()</code> is a method call, so <code>this</code> is <code>user</code>.</li>
  <li><code>detached()</code> is a plain call. In strict mode, which modules and classes use, <code>this</code> is <code>undefined</code>. In a sloppy browser script it would be <code>window</code> instead, a common follow-up.</li>
  <li>An arrow function has no <code>this</code> of its own. It uses the <code>this</code> of the code around it. Object literal braces are not a scope, so that is the top level of the module, where <code>this</code> is <code>undefined</code>.</li>
  <li>The arrow inside <code>nested</code> takes the method's <code>this</code>, which is <code>user</code>.</li>
  <li><code>bind</code> fixes <code>this</code> for good. <code>call</code> on a bound function cannot override it, and binding it again cannot either. All three print <code>Lin</code>.</li>
</ul>
`,
  hints: [
    'this is decided by how a function is called, except for arrows and bound functions.',
    'Snippets run in strict mode. What is this in a plain function call there?',
  ],
})
