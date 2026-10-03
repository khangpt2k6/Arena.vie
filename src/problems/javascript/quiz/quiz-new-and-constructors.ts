import type { Problem } from '../../types'
import { defineQuiz } from './define'
import snippet from './quiz-new-and-constructors.snippet.js?raw'

export const quizNewConstructors: Problem = defineQuiz({
  slug: 'quiz-new-and-constructors',
  title: 'Output: new and constructor returns',
  difficulty: 'Hard',
  budgetMinutes: 15,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'new, constructors that return values, and calling a constructor without new',
  topics: ['JavaScript', 'Output quiz', 'Prototypes', 'Classes'],
  summary:
    'Constructors that return an object, return a primitive, count instances, and get called without new.',
  snippet,
  explanation: `
<ul>
  <li><code>new F()</code> creates an object linked to <code>F.prototype</code>, runs <code>F</code> with <code>this</code> set to it, and returns it, unless <code>F</code> returns an object.</li>
  <li><code>ReturnsObject</code> returns an object, which replaces the new one. Its <code>kind</code> is <code>returned object</code>, and it is not an instance of <code>ReturnsObject</code>.</li>
  <li>A returned primitive is ignored, so <code>ReturnsPrimitive</code> gives the usual instance: <code>kept</code>, and <code>instanceof</code> is <code>true</code>.</li>
  <li>The static field is shared by the class. Two constructions make it <code>2</code>.</li>
  <li>A class cannot be called without <code>new</code>: <code>TypeError</code>.</li>
  <li><code>Plain()</code> without <code>new</code> is a plain call. In strict mode <code>this</code> is <code>undefined</code>, and setting a property on it is a <code>TypeError</code>. In sloppy mode it would quietly create a global <code>kind</code> instead.</li>
</ul>
`,
  hints: [
    'new uses what the constructor returns only when it is an object.',
    'What is this inside a plain function call in strict mode?',
  ],
})
