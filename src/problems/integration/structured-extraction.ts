import type { Problem, TestCase } from '../types'
import referencePython from './structured-extraction.reference.py?raw'
import runnerPython from './structured-extraction.runner.py?raw'
import starterPython from './structured-extraction.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an extractor that asks a language model for a person record in
JSON, validates the reply, and retries when the reply is unusable.</p>

<p>You are given a model client by the test harness. You must use this client as-is:</p>

<pre><code>model.complete(prompt)   # returns the reply as a str</code></pre>

<p><code>model.complete</code> may raise an exception, for example on a timeout.
The replies are scripted: the prompt wording is not tested.</p>

<p>Implement the following classes:</p>

<pre><code>class ReplyParser:
    def parse(self, reply) -&gt; dict | None


class Extractor:
    def __init__(self, model, max_attempts=3)
    def extract(self, text) -&gt; dict | None</code></pre>

<h3>Person record</h3>
<pre><code>{"name": str, "email": str, "age": int}</code></pre>
<ul>
  <li><code>name</code> is a non-empty string.</li>
  <li><code>email</code> is a string that contains <code>@</code>.</li>
  <li><code>age</code> is an integer from 0 to 150 inclusive. A boolean, a float or a string is not valid.</li>
</ul>

<h3>ReplyParser.parse(reply)</h3>
<p>Turn one reply into a person record, or return <code>None</code>.</p>
<p>Apply these steps in order:</p>
<ol>
  <li>Remove leading and trailing whitespace.</li>
  <li>If the text starts with three backticks (<code>\`\`\`</code>), remove the
  first line. Then, if the last line is three backticks, remove it too. Remove
  leading and trailing whitespace again.</li>
  <li>Remove every comma that is followed only by whitespace and then
  <code>}</code> or <code>]</code>.</li>
  <li>Parse the text as JSON. If parsing fails, or the result is not an object,
  return <code>None</code>.</li>
  <li>If any of <code>name</code>, <code>email</code>, <code>age</code> is
  missing or invalid, return <code>None</code>.</li>
  <li>Return a dict with exactly the keys <code>name</code>, <code>email</code>
  and <code>age</code>. Other keys are dropped.</li>
</ol>

<h3>Extractor.extract(text)</h3>
<p>Ask the model to extract a person record from <code>text</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>model.complete(prompt)</code> at most <code>max_attempts</code> times in total.</li>
  <li>If the reply contains no <code>{</code> character, it is a refusal. Return <code>None</code> immediately without retrying.</li>
  <li>Otherwise parse the reply with <code>ReplyParser</code>. If the result is valid, return it.</li>
  <li>If the reply is invalid, call the model again.</li>
  <li>If <code>model.complete</code> raises an exception, that attempt counts as failed. Call the model again.</li>
  <li>If every attempt fails, return <code>None</code>.</li>
  <li><code>extract</code> never raises.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The returned record</li>
  <li>The number of model calls</li>
</ol>
<p>Retrying after a refusal, or calling the model again after a valid reply,
returns the right record but fails the test because the call count is wrong.</p>
<p>The test client provides only a fixed number of scripted replies. An
unexpected extra call raises an error.</p>

<h3>Example</h3>
<pre><code>parser = ReplyParser()
parser.parse('\`\`\`json\\n{"name": "Ann", "email": "ann@x.io", "age": 31,}\\n\`\`\`')
# {"name": "Ann", "email": "ann@x.io", "age": 31}

extractor = Extractor(model)
extractor.extract("Ann (31) can be reached at ann@x.io")
# reply 1: {"full_name": "Ann", ...}   invalid, name is missing
# reply 2: {"name": "Ann", "email": "ann@x.io", "age": 31}
# returns {"name": "Ann", "email": "ann@x.io", "age": 31} after 2 calls</code></pre>
`

export const structuredExtraction: Problem = {
  slug: 'structured-extraction',
  title: 'Structured Extraction',
  difficulty: 'Easy',
  budgetMinutes: 30,
  category: 'integration',
  group: 'integration',
  topics: ['LLM output', 'Validation', 'Retry'],
  oopFocus: [
    'A pure parser class that can be tested one reply at a time',
    'Keeping the retry loop apart from the parsing rules',
    'Treating model output as untrusted input',
  ],
  summary: 'Get a validated JSON record out of a model that fences, drifts keys, refuses and times out.',
  description,
  levels: [],
  hints: [
    'Write ReplyParser first and run only the Parse samples. It has no model and no loop.',
    'Do the steps in the order the statement lists them. Unfencing after the comma fix gives different answers.',
    'In Python, True is an int. Check for bool before you accept age.',
    'The loop in extract has three exits: a refusal, a valid record, and running out of attempts.',
  ],
  editorial: `
<p>The work splits cleanly. <code>ReplyParser</code> turns a string into a
record or <code>None</code> and knows nothing about models. <code>Extractor</code>
owns the attempt count and decides when to stop.</p>

<h3>Why the parser is pure</h3>
<p>Every rule about the reply lives in <code>parse</code>, so it can be checked
with a plain string, which is what the <code>Parse</code> cases do. If the
parsing lived inside the retry loop, each rule could only be tested by
scripting a whole conversation.</p>

<h3>Refusals end the call</h3>
<p>A refusal is not a formatting mistake. Asking again spends a call that will
almost certainly be refused too, so the statement stops there, and the call
count catches a solution that keeps going.</p>

<h3>The bool trap</h3>
<p><code>isinstance(True, int)</code> is <code>True</code> in Python. Without
the extra check, <code>"age": true</code> would come back as age 1.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./structured-extraction.tests.json').then((module) => module.default as TestCase[]),
}
