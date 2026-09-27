import type { Problem, TestCase } from '../types'
import referencePython from './tool-calling-agent.reference.py?raw'
import runnerPython from './tool-calling-agent.runner.py?raw'
import starterPython from './tool-calling-agent.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an agent loop: send a question to a language model, run the tools
it asks for, send the results back, and return its final answer.</p>

<p>You are given a model client and a list of tools by the test harness. You
must use them as-is:</p>

<pre><code>model.complete(messages)   # returns the reply as a str
tool.name                  # str
tool.run(args)             # args is a dict, returns any value</code></pre>

<p><code>model.complete</code> and <code>tool.run</code> may raise exceptions.
The tools are written by the judge and do not inherit from any class of yours.
Some tests use tools this statement never mentions.</p>

<p>Implement the following classes:</p>

<pre><code>class ToolBox:
    def __init__(self, tools)
    def call(self, name, args) -&gt; str


class Agent:
    def __init__(self, model, tools, max_steps=5)
    def run(self, question) -&gt; str</code></pre>

<h3>Messages</h3>
<p><code>messages</code> is a list of dicts:</p>
<pre><code>{"role": "user" | "assistant" | "tool", "content": str}</code></pre>

<h3>Model replies</h3>
<p>A reply is a string that should contain one JSON object, either:</p>
<pre><code>{"tool": str, "args": dict}     # call a tool. "args" may be missing.
{"answer": any}                 # the final answer</code></pre>
<p>A reply is <strong>invalid</strong> if it is not valid JSON, is not an
object, or has neither an <code>"answer"</code> key nor a <code>"tool"</code>
key.</p>

<h3>ToolBox.call(name, args)</h3>
<p>Run the tool whose <code>name</code> matches and return the result as a
string.</p>
<ul>
  <li>No tool with that name: return <code>"error: unknown tool &lt;name&gt;"</code>.</li>
  <li>The tool raises an exception <code>e</code>: return <code>"error: " + str(e)</code>.</li>
  <li>Otherwise return <code>str(result)</code>.</li>
</ul>

<h3>Agent.run(question)</h3>
<p>Requirements:</p>
<ol>
  <li>Start a new list: <code>[{"role": "user", "content": question}]</code>. Nothing is kept from earlier runs.</li>
  <li>Each step, call <code>model.complete(messages)</code> with the full list.</li>
  <li>If <code>model.complete</code> raises, return <code>"error: model unavailable"</code> immediately.</li>
  <li>Append <code>{"role": "assistant", "content": reply}</code>.</li>
  <li>If the reply is invalid, append <code>{"role": "tool", "content": "error: invalid reply"}</code> and go to the next step.</li>
  <li>If the reply has an <code>"answer"</code> key, return <code>str(answer)</code>. This check comes before the <code>"tool"</code> check.</li>
  <li>Otherwise call the tool through <code>ToolBox.call</code>, using <code>{}</code> when <code>"args"</code> is missing, and append <code>{"role": "tool", "content": result}</code>.</li>
  <li>A step is one model call plus handling its reply, including running the tool. After <code>max_steps</code> steps without an answer, return <code>"error: step limit"</code>.</li>
</ol>
<p><code>run</code> never raises.</p>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The returned answer</li>
  <li>For every model call, how many messages the model received and what the last one was</li>
  <li>Every tool call, with its arguments</li>
</ol>
<p>Sending only the newest message instead of the full list, or dropping the
assistant messages, returns the right answer but fails the test because the
message count is wrong.</p>
<p>The model client provides only a fixed number of scripted replies. An
unexpected extra call raises an error.</p>

<h3>Example</h3>
<pre><code>agent = Agent(model, [AddTool(), WeatherTool()], max_steps=5)

agent.run("What is 2 + 3?")
# model receives 1 message, replies {"tool": "add", "args": {"a": 2, "b": 3}}
# the add tool returns 5
# model receives 3 messages, the last is {"role": "tool", "content": "5"}
# model replies {"answer": "2 + 3 = 5"}
# returns "2 + 3 = 5"</code></pre>
`

export const toolCallingAgent: Problem = {
  slug: 'tool-calling-agent',
  title: 'Tool Calling Agent',
  difficulty: 'Hard',
  budgetMinutes: 45,
  category: 'integration',
  group: 'integration',
  topics: ['LLM agents', 'Error handling', 'Interfaces'],
  oopFocus: [
    'Programming to a tool interface the judge supplies, with no isinstance and no name checks',
    'Turning every failure into data the model can react to',
    'A loop with a hard bound and exactly one place that ends it',
  ],
  summary: 'Run a model tool loop that survives unknown tools, tools that raise, invalid replies and a step limit.',
  description,
  levels: [],
  hints: [
    'Build ToolBox first: a dict from tool.name to tool, and a try/except around run.',
    'Parse the reply in a helper that returns a dict or None. Every invalid shape becomes None.',
    'Append the assistant message before you decide what the reply means. The count the judge checks includes it.',
    'The judge supplies a tool you have never seen. If your code mentions "add" or "weather" anywhere, that case will fail.',
  ],
  editorial: `
<p>The loop has one job: keep the conversation going until the model answers
or the steps run out. Everything that can go wrong along the way, an unknown
tool, a tool that raises, a reply that is not JSON, is turned into a tool
message so the model can try something else.</p>

<h3>ToolBox owns the tool failures</h3>
<p><code>ToolBox.call</code> always returns a string. That keeps the loop free
of try blocks around tools, and it is why a tool the judge adds later needs no
change anywhere: the box looks tools up by <code>name</code> and calls
<code>run</code>, and that is the whole interface.</p>

<h3>The transcript is the contract</h3>
<p>The model is stateless. It only knows what is in the list it is handed, so
the full history, with the assistant turns, has to go back every time. The
judge checks the message count on every call because that is the mistake that
passes on the first step and breaks on the second.</p>

<h3>Exits</h3>
<p><code>run</code> ends in exactly three ways: an answer, a model failure,
or the step limit. The loop bound is what guarantees the third one exists; a
<code>while True</code> loop turns a model that never answers into a hang.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./tool-calling-agent.tests.json').then((module) => module.default as TestCase[]),
}
