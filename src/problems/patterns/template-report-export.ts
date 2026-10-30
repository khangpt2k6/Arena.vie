import type { Problem, TestCase } from '../types'
import referencePython from './template-report-export.reference.py?raw'
import runnerPython from './template-report-export.runner.py?raw'
import starterPython from './template-report-export.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a report exporter for several formats. Every format writes a
header, then the rows, then possibly a footer, in that order. The order lives
once in a base class method, and each format overrides only the steps that
differ.</p>

<p>The tests define two exporter classes of their own. Each subclasses your
<code>Exporter</code> and overrides only <code>header</code>, <code>row</code>
and <code>footer</code>:</p>

<pre><code>class TsvExporter(Exporter):
    name = "tsv"
    def header(self, columns) -&gt; str        # "\\t".join(columns)
    def row(self, columns, values) -&gt; str   # "\\t".join(values)
    def footer(self, count) -&gt; str          # "# {count}"

class BareExporter(Exporter):
    name = "bare"
    def header(self, columns) -&gt; str        # ""
    def row(self, columns, values) -&gt; str   # " ".join(values)
    def footer(self, count) -&gt; str          # ""</code></pre>

<p>Implement the following classes:</p>

<pre><code>class Exporter:
    name: str
    def export(self, columns, rows) -&gt; str
    def header(self, columns) -&gt; str
    def row(self, columns, values) -&gt; str
    def footer(self, count) -&gt; str
    def escape(self, value) -&gt; str
    def row_separator(self) -&gt; str
    def include_footer(self) -&gt; bool


class CsvExporter(Exporter):
    name: str
    def header(self, columns) -&gt; str
    def row(self, columns, values) -&gt; str
    def footer(self, count) -&gt; str
    def escape(self, value) -&gt; str
    def include_footer(self) -&gt; bool


class JsonExporter(Exporter):
    name: str
    def header(self, columns) -&gt; str
    def row(self, columns, values) -&gt; str
    def footer(self, count) -&gt; str
    def escape(self, value) -&gt; str
    def row_separator(self) -&gt; str


class MarkdownExporter(Exporter):
    name: str
    def header(self, columns) -&gt; str
    def row(self, columns, values) -&gt; str
    def footer(self, count) -&gt; str
    def escape(self, value) -&gt; str


class ExportRegistry:
    def __init__(self)
    def register(self, exporter) -&gt; None
    def names(self) -&gt; list[str]
    def export(self, name, columns, rows) -&gt; str</code></pre>

<h3>Reports</h3>
<ul>
  <li><code>columns</code> is a list of strings.</li>
  <li><code>rows</code> is a list of rows. Each row is a list of string values.</li>
  <li>A row may hold more values than there are columns.</li>
</ul>

<h3>Steps and hooks</h3>
<p><code>Exporter.name</code> is <code>"exporter"</code>.</p>
<p>Three steps have no default. Every format overrides them:</p>
<ul>
  <li><code>header(columns)</code> returns the header text.</li>
  <li><code>row(columns, values)</code> returns the text of one row.</li>
  <li><code>footer(count)</code> returns the footer text for <code>count</code> rows.</li>
</ul>
<p>Three hooks have a default on <code>Exporter</code>. A format overrides one
only when it needs a different answer:</p>
<ul>
  <li><code>escape(value)</code> returns <code>value</code> unchanged.</li>
  <li><code>row_separator()</code> returns <code>"\\n"</code>.</li>
  <li><code>include_footer()</code> returns <code>True</code>. It always returns the bool <code>True</code> or <code>False</code>, never another value.</li>
</ul>

<h3>Formats</h3>
<p><code>CsvExporter</code>, name <code>"csv"</code>:</p>
<ul>
  <li><code>header</code> returns <code>",".join(columns)</code>.</li>
  <li><code>row</code> returns <code>",".join(values)</code>.</li>
  <li><code>footer</code> returns <code>""</code>, and <code>include_footer</code> returns <code>False</code>.</li>
  <li><code>escape</code>: if the value contains <code>,</code> or <code>"</code>, double every <code>"</code> in it and wrap the result in double quotes. Otherwise return it unchanged. <code>a"b</code> becomes <code>"a""b"</code> and <code>a,b</code> becomes <code>"a,b"</code>.</li>
  <li><code>row_separator</code> keeps the default.</li>
</ul>
<p><code>JsonExporter</code>, name <code>"json"</code>:</p>
<ul>
  <li><code>header</code> returns <code>"["</code> and <code>footer</code> returns <code>"]"</code>.</li>
  <li><code>row</code> returns two spaces, then <code>{</code>, then one <code>"{column}": "{value}"</code> pair per column joined by <code>", "</code>, then <code>}</code>.</li>
  <li>Columns and values are paired by position, and pairing stops at the end of the shorter list.</li>
  <li><code>row_separator</code> returns <code>",\\n"</code>.</li>
  <li><code>escape</code> replaces <code>\\</code> with <code>\\\\</code>, then replaces <code>"</code> with <code>\\"</code>.</li>
  <li><code>include_footer</code> keeps the default.</li>
</ul>
<p>Columns <code>name</code> and <code>city</code> with two rows export as:</p>
<pre><code>[
  {"name": "ada", "city": "london"},
  {"name": "bo", "city": "paris"}
]</code></pre>
<p><code>MarkdownExporter</code>, name <code>"markdown"</code>:</p>
<ul>
  <li><code>header</code> returns two lines joined by <code>"\\n"</code>: <code>"| " + " | ".join(columns) + " |"</code>, then the same shape with <code>---</code> in place of every column name. For columns <code>a</code> and <code>b</code> that is <code>| a | b |</code> and <code>| --- | --- |</code>.</li>
  <li><code>row</code> returns <code>"| " + " | ".join(values) + " |"</code>.</li>
  <li><code>footer</code> returns <code>"_{count} rows_"</code>, except <code>"_1 row_"</code> when <code>count</code> is <code>1</code>.</li>
  <li><code>escape</code> replaces every <code>|</code> with <code>\\|</code>.</li>
  <li><code>row_separator</code> and <code>include_footer</code> keep the defaults.</li>
</ul>

<h3>Extensibility</h3>
<ul>
  <li><code>export</code> is written once, on <code>Exporter</code>. No subclass overrides it.</li>
  <li><code>export</code> gets every varying piece by calling the step and hook methods. It must call <code>escape</code>, <code>row_separator</code> and <code>include_footer</code>, not repeat their work.</li>
  <li><code>TsvExporter</code> and <code>BareExporter</code> must work through <code>export</code>, <code>ExportRegistry</code> and the three default hooks.</li>
</ul>

<h3>Exporter.export(columns, rows)</h3>
<p>Build the whole document and return it as one string.</p>
<p>Requirements:</p>
<ol>
  <li>Call <code>header(columns)</code>. Include the result if it is not <code>""</code>.</li>
  <li>For each row, pass every value through <code>escape</code>, then call <code>row(columns, escaped_values)</code>. Join the row strings with <code>row_separator()</code>. Include the joined text if it is not <code>""</code>.</li>
  <li>If <code>include_footer()</code> returns <code>True</code>, call <code>footer(len(rows))</code>. Include the result if it is not <code>""</code>.</li>
  <li>Join the included pieces with <code>"\\n"</code> and return the result. With no pieces, return <code>""</code>.</li>
</ol>
<ul>
  <li>Column names are never passed through <code>escape</code>.</li>
  <li>An exporter keeps no state between calls, so the same object can export any number of times.</li>
</ul>

<h3>ExportRegistry.register(exporter)</h3>
<p>Store <code>exporter</code> under its own <code>name</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Registering an exporter whose name is already registered replaces the old one.</li>
</ul>

<h3>ExportRegistry.names()</h3>
<p>Return the registered names as a list, sorted ascending.</p>

<h3>ExportRegistry.export(name, columns, rows)</h3>
<p>Return <code>export(columns, rows)</code> of the exporter registered under
<code>name</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>name</code> is not registered, raise <code>KeyError("unknown exporter: {name}")</code>, for example <code>KeyError("unknown exporter: xml")</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Column names and values are strings. There is no type conversion.</li>
  <li>A report may have zero rows and zero columns.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>Every exported document, line by line</li>
  <li>The list returned by <code>names</code></li>
  <li>The <code>KeyError</code> message for an unknown name</li>
  <li>For each built-in and test-defined exporter, the values of <code>row_separator()</code>, <code>include_footer()</code> and <code>escape('a,b"c|d')</code></li>
</ol>
<p>An <code>export</code> that writes <code>"\\n"</code> between rows instead
of calling <code>row_separator()</code>, or that skips the
<code>include_footer()</code> check, still produces correct CSV but produces
the wrong document for <code>JsonExporter</code> and the test-defined exporters.</p>

<h3>Example</h3>
<pre><code>registry = ExportRegistry()
registry.register(CsvExporter())
registry.names()
# ["csv"]

registry.export("csv", ["name", "city"], [["ada", "london"]])
# "name,city\\nada,london"

csv = CsvExporter()
csv.row_separator()       # "\\n"
csv.include_footer()      # False
csv.escape('a,b"c|d')     # '"a,b""c|d"'</code></pre>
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
  <li><code>export</code>: O(n * m) in rows and columns, which is the size of the output and cannot be beaten.</li>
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
