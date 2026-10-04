import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-add-commas.reference.js?raw'
import runnerJavaScript from './js-add-commas.runner.js?raw'
import starterJavaScript from './js-add-commas.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Teach every string in the program a new method, then make that method
behave like one the language shipped with. This is a JavaScript round, so it
ships in JavaScript only.</p>

<h3>How HubSpot asks this</h3>
<p>HubSpot's prep page says the JavaScript session is about the depths of the
language, core functions rather than a framework. Candidates describe a run of
small prompts that each get one step deeper, and after every answer the same
two questions: "edge cases?" and "efficiency?". One reported prompt was this
one, word for word: add commas between each character of a string, so that
<code>'hello'.addCommas()</code> works. The follow-ups are about what extending
a built-in actually does to the rest of the program, and about strings that are
not plain ASCII.</p>

<h3>Strings in JavaScript</h3>
<ul>
  <li>A string is a sequence of UTF-16 code units. <code>'😀'.length</code> is 2, because that emoji is one code point stored as a surrogate pair.</li>
  <li><code>for..of</code> and <code>Array.from</code> walk a string by code point. Indexing and <code>split('')</code> walk it by code unit.</li>
  <li>Some things a reader sees as one character are several code points: a flag is two regional indicators, and <code>'e\\u0301'</code> is an <code>e</code> followed by a combining accent. This problem works in code points, so those are split.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Strings are at most 1,000 code points long and never contain a lone surrogate.</li>
  <li>Use only the language itself. No libraries.</li>
</ul>
`

export const jsAddCommas: Problem = {
  slug: 'js-add-commas',
  title: 'String.prototype.addCommas',
  difficulty: 'Easy',
  budgetMinutes: 20,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Prototypes', 'Strings', 'Unicode', 'Property descriptors'],
  oopFocus: [
    'Extend a built-in prototype without leaking into for..in',
    'Treat a string as code points, not UTF-16 code units',
    'Let a default parameter, not ||, decide what counts as missing',
  ],
  summary:
    "Make 'hello'.addCommas() return 'h,e,l,l,o' without breaking emoji, add a separator and hide the method from for..in, then group a number's digits in threes by hand.",
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'addCommas',
      goal: 'Add a method to every string and split by code point',
      description: "Make 'hello'.addCommas() return 'h,e,l,l,o'.",
      statement: `
<h3>Objective</h3>
<p>Give every string a method <code>addCommas()</code> that puts a comma between each pair of neighbouring characters.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
String.prototype.addCommas = function () { ... }   // returns a string</code></pre>

<h3>str.addCommas()</h3>
<p>Return a new string: the characters of <code>str</code> in order, with <code>,</code> between each neighbouring pair.</p>
<p>Requirements:</p>
<ul>
  <li>A character is a code point. A surrogate pair such as <code>'😀'</code> is one character and must stay whole.</li>
  <li>An empty string gives <code>''</code>, and a one character string gives itself.</li>
  <li>Always return a string primitive, never a <code>String</code> object. Inside the method, <code>this</code> may be a boxed <code>String</code>, so <code>return this</code> is the wrong answer for the short cases.</li>
  <li>Do not change <code>str</code>. Strings are immutable anyway, so this only rules out tricks.</li>
</ul>

<h3>Important</h3>
<p>The runner calls the method on string literals and prints the result with
<code>JSON.stringify</code>, followed by its <code>typeof</code>.</p>

<h3>Example</h3>
<pre><code>'hello'.addCommas()    // 'h,e,l,l,o'
'ab'.addCommas()       // 'a,b'
''.addCommas()         // ''
'a😀b'.addCommas()     // 'a,😀,b'    not 'a,\\ud83d,\\ude00,b'
'a,b'.addCommas()      // 'a,,,,b'    the comma in the input is a character too</code></pre>
`,
    },
    {
      level: 2,
      minutes: 5,
      title: 'A separator, and a polite prototype',
      goal: 'Take an optional argument and define the method like a built-in',
      description: 'Accept a separator, and keep the method out of for..in.',
      statement: `
<h3>Objective</h3>
<p>The interviewer asks two things. Can the separator be chosen? And what
happens to code that loops over a string with <code>for..in</code> now that every
string has an extra property?</p>

<p>This level changes the signature:</p>

<pre><code>// JavaScript
str.addCommas(separator = ',')   // returns a string</code></pre>

<h3>str.addCommas(separator)</h3>
<ul>
  <li>Characters are joined with <code>separator</code> instead of always <code>,</code>.</li>
  <li>When <code>separator</code> is left out or is <code>undefined</code>, use <code>','</code>. That is the only case that falls back. <code>''</code> and <code>0</code> are real separators, so <code>'abc'.addCommas('')</code> is <code>'abc'</code> and <code>'abc'.addCommas(0)</code> is <code>'a0b0c'</code>.</li>
  <li>Any other value is turned into a string the way <code>Array.prototype.join</code> does it, so <code>null</code> joins with <code>'null'</code> and <code>false</code> with <code>'false'</code>.</li>
  <li>A separator may be longer than one character.</li>
</ul>

<h3>Defined like a built-in</h3>
<p>The built-in string methods are properties of <code>String.prototype</code> that are writable, configurable and <strong>not enumerable</strong>. Define <code>addCommas</code> the same way, so that:</p>
<ul>
  <li><code>for (const key in new String('ab'))</code> still finds only <code>'0'</code> and <code>'1'</code>.</li>
  <li>Its property descriptor has <code>enumerable: false</code>, <code>writable: true</code> and <code>configurable: true</code>.</li>
</ul>
<p>Plain assignment (<code>String.prototype.addCommas = ...</code>) creates an enumerable property, so it does not pass this level.</p>

<h3>Important</h3>
<p><code>Enum</code> lines print the keys <code>for..in</code> found on a <code>String</code> object, comma separated. <code>Desc</code> lines print the descriptor of <code>String.prototype.addCommas</code>.</p>

<h3>Example</h3>
<pre><code>'hello'.addCommas('-')    // 'h-e-l-l-o'
'hello'.addCommas()       // 'h,e,l,l,o'
'ab'.addCommas(', ')      // 'a, b'
'abc'.addCommas('')       // 'abc'

const keys = []
for (const key in new String('ab')) keys.push(key)
keys                      // ['0', '1'], no 'addCommas'</code></pre>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Thousands separators by hand',
      goal: 'Group digits without the locale formatters',
      description: 'Format a number with commas between groups of three digits.',
      statement: `
<h3>Objective</h3>
<p>The same idea, applied to numbers: put a comma between every group of three
digits, the way a price or a row count is shown in a dashboard. The interviewer
wants it done by hand, so the locale formatters are off limits.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
function formatThousands(n)   // returns a string</code></pre>

<h3>formatThousands(n)</h3>
<p>Return the decimal text of <code>n</code> with a <code>,</code> between each group of three digits of the integer part, counted from the right.</p>
<p>Requirements:</p>
<ul>
  <li>The digits are exactly the ones <code>String(n)</code> gives. <code>1234567.891</code> becomes <code>'1,234,567.891'</code>, never <code>'1,234,567.8910000000000764'</code>.</li>
  <li>Only the integer part is grouped. The fraction is copied as it is, however many digits it has: <code>1234.5678</code> becomes <code>'1,234.5678'</code>.</li>
  <li>A negative number keeps its <code>-</code> in front and the sign is not a digit: <code>-999</code> is <code>'-999'</code> and <code>-1000</code> is <code>'-1,000'</code>.</li>
  <li><code>-0</code> gives <code>'0'</code>, like <code>String(-0)</code>.</li>
  <li><code>NaN</code>, <code>Infinity</code> and <code>-Infinity</code> give <code>String(n)</code> unchanged.</li>
  <li>Do not call <code>toLocaleString</code> or <code>Intl.NumberFormat</code>. They depend on the locale, they round to three decimals by default, and the judge replaces both with functions that throw while your code runs.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>n</code> is a number. Tests never pass one whose <code>String(n)</code> uses an exponent, so <code>n</code> is 0, not finite, or has an absolute value from 0.000001 up to but not including 1e21.</li>
</ul>

<h3>Example</h3>
<pre><code>formatThousands(1234567.891)   // '1,234,567.891'
formatThousands(1000)          // '1,000'
formatThousands(999)           // '999'
formatThousands(-1234.5)       // '-1,234.5'
formatThousands(0)             // '0'</code></pre>
`,
    },
  ],
  hints: [
    "Array.from('a😀b') is ['a', '😀', 'b'], while 'a😀b'.split('') cuts the emoji into two broken halves. Once you have an array of characters, join does the rest.",
    'Inside a method added to String.prototype, this is the string the method was called on. In sloppy mode it is a boxed String object, which is one more reason to build a new string rather than return this.',
    'A default parameter (separator = ",") replaces only undefined. separator || "," also replaces "" and 0, which is exactly the bug the level 2 tests look for.',
    'Object.defineProperty(String.prototype, "addCommas", { value, writable: true, enumerable: false, configurable: true }) is how the built-ins are defined. The three flags all default to false when you leave them out.',
    "For the formatter, start from String(n), take off the sign, split on '.', and group only the integer part. A regex like /\\B(?=(\\d{3})+(?!\\d))/g run over the whole text also puts commas into a long fraction.",
  ],
  editorial: `
<p>This is a warm up in a round of warm ups, and the interviewer is not grading
the one liner. They are grading what you say when they ask "edge cases?" and
whether you know what touching a built-in prototype costs.</p>

<h3>Level 1</h3>
<pre><code>String.prototype.addCommas = function () {
  return Array.from(this).join(',')
}</code></pre>
<p>Three traps sit in that line.</p>
<ul>
  <li><strong>Code units.</strong> <code>this.split('')</code> and a loop over <code>this[i]</code> both walk UTF-16 code units, so <code>'😀'</code> comes out as two lone surrogates with a comma between them. <code>Array.from</code> and <code>for..of</code> use the string iterator, which yields code points.</li>
  <li><strong>Arrow functions.</strong> <code>String.prototype.addCommas = () =&gt; ...</code> has no <code>this</code> of its own, so it cannot see the string it was called on. A method that reads <code>this</code> has to be a <code>function</code>.</li>
  <li><strong>Returning <code>this</code>.</strong> An early return for short strings, <code>if (this.length &lt; 2) return this</code>, hands back a <code>String</code> object in sloppy mode. It prints the same, but <code>typeof</code> is <code>'object'</code> and <code>=== ''</code> is false.</li>
</ul>
<p>Grapheme clusters (a flag, a skin tone, an accent written as a combining mark) are a good thing to mention. Splitting by what a reader sees needs <code>Intl.Segmenter</code>, and this problem deliberately stops at code points.</p>
<p>Time and space are O(n) in the length of the string. String concatenation in a loop is also fine in modern engines, but <code>join</code> says what you mean.</p>

<h3>Level 2</h3>
<pre><code>Object.defineProperty(String.prototype, 'addCommas', {
  value: function addCommas(separator = ',') {
    return Array.from(this).join(separator)
  },
  writable: true,
  enumerable: false,
  configurable: true,
})</code></pre>
<p>A default parameter only fires for <code>undefined</code>, which is exactly the rule. <code>separator || ','</code> is the common wrong answer: it turns <code>''</code> and <code>0</code> into commas. <code>join</code> already converts any other value with <code>String</code>, so nothing else is needed.</p>
<p>Plain assignment to a prototype creates an enumerable property, and every <code>for..in</code> over any string, or over an object that inherits from a patched <code>Object.prototype</code>, starts finding it. That is the concrete reason "do not extend built-ins" is a rule. <code>defineProperty</code> with <code>enumerable: false</code> is how the language defines its own methods, and its flags default to <code>false</code>, so forgetting <code>writable</code> and <code>configurable</code> leaves a method nobody can replace or delete later.</p>

<h3>Level 3</h3>
<pre><code>function formatThousands(n) {
  if (!Number.isFinite(n)) return String(n)
  const text = String(n)
  const sign = text.startsWith('-') ? '-' : ''
  const [whole, fraction] = text.slice(sign.length).split('.')
  const groups = []
  for (let end = whole.length; end &gt; 0; end -= 3) {
    groups.unshift(whole.slice(Math.max(0, end - 3), end))
  }
  return sign + groups.join(',') + (fraction === undefined ? '' : '.' + fraction)
}</code></pre>
<p>Working on the text instead of the number avoids float noise: <code>1234567.891 % 1</code> is <code>0.8910000000000764</code>. Taking the sign off first avoids <code>'-,999'</code>, the bug a loop that counts every character produces. The popular regex <code>/\\B(?=(\\d{3})+(?!\\d))/g</code> is fine for integers but groups a fraction of four or more digits too, giving <code>'1,234.5,678'</code>. <code>String(-0)</code> is already <code>'0'</code>, so <code>-0</code> needs no special case. It is O(d) in the number of digits.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Should you extend built-ins at all?</strong> In application code, almost never: two libraries can define the same name differently, and a future version of the language can add a method with that name and different behaviour (this is why <code>Array.prototype.flatten</code> had to be renamed <code>flat</code>). A plain function, <code>addCommas(str)</code>, has none of these problems.</li>
  <li><strong>Polyfills.</strong> The one legitimate case is a polyfill, which only defines the method when it is missing: <code>if (!String.prototype.at) Object.defineProperty(...)</code>.</li>
  <li><strong>Graphemes.</strong> <code>[...new Intl.Segmenter().segment(str)].map((s) =&gt; s.segment)</code> splits the way a reader sees it, flags and skin tones included.</li>
  <li><strong>Locales.</strong> In a real product you would use <code>Intl.NumberFormat</code>, because Germany writes <code>1.234,5</code> and India groups lakhs as <code>12,34,567</code>. The by-hand version is about knowing what that call is doing for you.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () => import('./js-add-commas.tests.json').then((module) => module.default as TestCase[]),
}
