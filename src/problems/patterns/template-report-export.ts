import type { Problem, TestCase } from '../types'
import referencePython from './template-report-export.reference.py?raw'
import runnerPython from './template-report-export.runner.py?raw'
import starterPython from './template-report-export.starter.py?raw'

const description = `
<p>Design a report exporter that writes several formats. Every format writes a header, then the rows, then possibly a footer, always in that order. Only the pieces differ, so the order lives once in a base class and each varying piece is left to a subclass.</p>

<h3>Exporter</h3>
<pre><code>def export(self, columns: list[str], rows: list[list[str]]) -> str</code></pre>
<p><code>export</code> defines the step order once. A subclass never overrides it.</p>
<p>Three steps have no sensible default, so every format supplies them:</p>
<pre><code>def header(self, columns: list[str]) -> str
def row(self, columns: list[str], values: list[str]) -> str
def footer(self, count: int) -> str</code></pre>
<p>Three hooks have a default on the base class, so a format overrides one only when it needs to:</p>
<pre><code>def escape(self, value: str) -> str        # returns the value unchanged
def row_separator(self) -> str             # returns '\n'
def include_footer(self) -> bool           # returns True</code></pre>

<h3>What export does, in order</h3>
<ol>
  <li>Call <code>header(columns)</code>, and include the result only when it is not the empty string.</li>
  <li>Pass every value through <code>escape</code>, build each row with <code>row(columns, escaped)</code>, and join the rows with <code>row_separator()</code>. Include that block only when it is not empty.</li>
  <li>When <code>include_footer()</code> is true, call <code>footer(count)</code> with the number of rows, and include the result only when it is not the empty string.</li>
  <li>Join the pieces that were included with a newline.</li>
</ol>

<h3>The three formats</h3>
<ul>
  <li><code>CsvExporter</code>, name <code>'csv'</code>. Header and rows are comma joined. It has no footer, so it turns <code>include_footer</code> off. <code>escape</code> wraps a value containing a comma or a double quote in double quotes and doubles any quote inside, so <code>a"b</code> becomes <code>"a""b"</code>.</li>
  <li><code>JsonExporter</code>, name <code>'json'</code>. The header is <code>[</code> and the footer is <code>]</code>. A row is <code>'  {"col": "value", "col": "value"}'</code>, with two spaces of indent. Rows are separated by <code>',\n'</code>. <code>escape</code> backslash escapes a backslash and a double quote, in that order.</li>
  <li><code>MarkdownExporter</code>, name <code>'markdown'</code>. The header is the titles row <code>'| a | b |'</code> and a rule row <code>'| --- | --- |'</code> joined by a newline. A row is <code>'| v | v |'</code>. The footer is <code>'_3 rows_'</code>, and <code>'_1 row_'</code> for exactly one row. <code>escape</code> backslash escapes a pipe.</li>
</ul>

<h3>ExportRegistry</h3>
<pre><code>ExportRegistry()
def register(self, exporter) -> None
def names(self) -> list[str]
def export(self, name: str, columns, rows) -> str</code></pre>
<ul>
  <li><code>register(exporter)</code> stores it under its own <code>name</code>. Registering a name again replaces it.</li>
  <li><code>names()</code> returns the registered names, sorted ascending.</li>
  <li><code>export(name, columns, rows)</code> runs that exporter. An unregistered name raises <code>KeyError('unknown exporter: xml')</code>.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>Here inheritance is the extension mechanism, so the requirement differs from the other drills. The judge writes its own exporter as a subclass of <code>Exporter</code> and overrides only <code>header</code>, <code>row</code> and <code>footer</code>, relying on the base defaults for the other three hooks.</p>
<p>An <code>export</code> that inlines the work of <code>escape</code>, <code>row_separator</code> or <code>include_footer</code> rather than calling them produces the wrong document for that subclass.</p>

<h3>Constraints</h3>
<ul>
  <li>Columns and values are plain strings. There is no type conversion anywhere.</li>
  <li>A report may have zero rows, and a report may have zero columns.</li>
  <li>An exporter holds no state between calls, so the same instance may export twice.</li>
</ul>
`

export const templateReportExport: Problem = {
  slug: 'template-report-export',
  title: 'Template Method: Report Export',
  difficulty: 'Medium',
  budgetMinutes: 45,
  category: 'pattern',
  group: 'interfaces',
  topics: ['Template method', 'Inheritance', 'Hooks', 'Open closed principle'],
  oopFocus: [
    'Fix the order of an algorithm once and vary only its steps',
    'Separate a step that must be supplied from a hook that has a default',
    'Call your own hooks rather than doing their work in the template',
  ],
  summary:
    'Put the fixed order of an export in a base class and leave the varying pieces to subclasses, with defaults for the hooks most formats do not need.',
  description,
  levels: [],
  hints: [
    'Write `export` once in the base class and never mention a format in it. If the word csv appears anywhere in `export`, the pattern has been lost.',
    'A step with no sensible default should raise NotImplementedError in the base. A hook with a default should return that default.',
    'Call `self.escape`, `self.row_separator` and `self.include_footer` from the template. Hard coding a newline is the mistake that only shows up under a subclass that wanted a different one.',
    'Assemble the included pieces into a list and join once at the end. Deciding inclusion while concatenating is where the stray blank lines come from.',
    'CSV is the format that needs `include_footer` off, and JSON is the one that needs a different `row_separator`. Between them they exercise both hooks.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is actually the same across formats?</strong> The order: header, rows, footer. Naming that out loud is the whole insight, because it is the only thing that belongs in the base class.</li>
  <li><strong>Which steps are required and which have defaults?</strong> Worth separating explicitly. A required step with a default is how a subclass silently produces a half correct document.</li>
  <li><strong>Should the template be overridable?</strong> No. If a subclass can reorder the steps, the base class has stopped guaranteeing anything and the pattern is only a naming convention.</li>
  <li><strong>Why inheritance here, when composition is usually the answer?</strong> Because the varying parts are steps <em>inside</em> one algorithm, not a whole behaviour. Strategy would mean passing three or six functions to every call.</li>
  <li><strong>What about an empty header or an empty row set?</strong> Ask, because the answer decides whether the output has stray blank lines, and that is the kind of bug a test catches long after a human review misses it.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li><strong>Template Method.</strong> A base class owns an algorithm's shape and defers its steps. Inheritance is the mechanism, deliberately, which makes this the counterexample to "always prefer composition".</li>
  <li>The distinction that matters is <strong>abstract step</strong> versus <strong>hook</strong>. A step has no default and every subclass must supply it. A hook has a default and exists so the common case needs no code at all.</li>
  <li>Compare with Strategy, which is the same variation expressed as objects passed in. Template Method is the right shape when the pieces only make sense together and there are more than two of them.</li>
</ul>

<h3>The template, and what it must not do</h3>
<pre><code>def export(self, columns, rows):
    pieces = []
    head = self.header(columns)
    if head:
        pieces.append(head)
    body = self.row_separator().join(
        self.row(columns, [self.escape(v) for v in values]) for values in rows
    )
    if body:
        pieces.append(body)
    if self.include_footer():
        foot = self.footer(len(rows))
        if foot:
            pieces.append(foot)
    return '\\n'.join(pieces)</code></pre>
<ul>
  <li>No format is named. That is the test: if the template ever asks which format it is running, the variation has leaked back into the base class and adding a format means editing it.</li>
  <li>Every varying decision is a <code>self.</code> call. Writing <code>'\\n'.join(...)</code> for the rows instead of <code>self.row_separator().join(...)</code> works for two of the three formats, which is what makes it a hard bug to spot.</li>
  <li>Collecting pieces and joining once is what keeps an empty header from leaving a leading blank line. Concatenating as you go needs a separate rule for every combination of empty parts.</li>
</ul>

<h3>Steps versus hooks</h3>
<pre><code>def row(self, columns, values):
    raise NotImplementedError      # a step: no default is honest

def escape(self, value):
    return value                   # a hook: most formats want exactly this</code></pre>
<ul>
  <li><code>NotImplementedError</code> on a step turns a missing override into an immediate, obvious failure. Returning <code>''</code> instead would produce a document that looks nearly right.</li>
  <li>The hook defaults are chosen so that the least demanding format overrides nothing. CSV then overrides <code>escape</code> and <code>include_footer</code>, and JSON overrides <code>escape</code> and <code>row_separator</code>. Each override earns its place.</li>
  <li>A hook is also documentation. Its presence tells a subclass author which parts of the algorithm are theirs to change, which is not obvious from the template alone.</li>
</ul>

<h3>Why escaping belongs to the format</h3>
<ul>
  <li>The delimiter is the reason escaping exists, and each format has a different one. A comma is data in JSON and structure in CSV.</li>
  <li>The template applies <code>escape</code> to every value before handing it to <code>row</code>, so a format cannot forget to. Leaving it to <code>row</code> would mean three chances to get it wrong instead of one place that guarantees it.</li>
  <li>Order matters inside a single escape. JSON escapes the backslash first and then the quote, because doing it the other way round would escape the backslash it just inserted.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>export</code>: O(n Ã— m) in rows and columns, which is the size of the output and cannot be beaten.</li>
  <li><code>register</code>, <code>export</code> on the registry: O(1) dictionary work. <code>names</code> is O(k log k) for the sort.</li>
  <li>Memory is O(size of the document), because the pieces are assembled before joining. Streaming row by row would be O(1) beyond one row, and is the right change the moment a report does not fit in memory.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Branching on the format inside <code>export</code>, which is the pattern turned inside out.</li>
  <li>Hard coding the row separator, so a format that wants a different one cannot have it.</li>
  <li>Skipping <code>escape</code> in the template and doing it inside each <code>row</code>, so a new format silently exports unescaped data.</li>
  <li>Giving an abstract step a default return, so a subclass that forgets it produces a plausible wrong document.</li>
  <li>Overriding <code>export</code> in a subclass, which removes the only guarantee the base class was making.</li>
  <li>Concatenating as you go, so an empty header or an empty row set leaves a blank line.</li>
  <li>Escaping the quote before the backslash in JSON, which double escapes.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Streaming.</strong> Yielding lines instead of returning a string keeps the same step order and makes the export work on a report larger than memory.</li>
  <li><strong>Template Method against Strategy.</strong> The same variation as injected objects removes the inheritance, and costs a parameter per step. Worth being able to argue either way.</li>
  <li><strong>Enforcing the template.</strong> Python cannot make a method final. Naming the convention, or checking in a metaclass, is the honest answer.</li>
  <li><strong>Per column formatting.</strong> Dates and numbers need a formatter per column, which is a second axis of variation and pushes toward composing formatters rather than more subclasses.</li>
  <li><strong>Round tripping.</strong> An importer for each format is the mirror image, and it is where escaping stops being cosmetic.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./template-report-export.tests.json').then((module) => module.default as TestCase[]),
}
