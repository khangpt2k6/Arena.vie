import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './mongodb-document-query.leetcode.json'
import referenceJavaScript from './mongodb-document-query.reference.js?raw'
import referencePython from './mongodb-document-query.reference.py?raw'
import starterJavaScript from './mongodb-document-query.starter.js?raw'
import starterPython from './mongodb-document-query.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given JSON documents. A <strong>document</strong> is a JSON
object whose values are strings, numbers, booleans, other objects and
arrays, nested to any depth. No value is ever <code>null</code>.</p>
<p>Each level adds a way to read or match documents: find a key anywhere,
follow a dotted path (the way MongoDB names nested fields), then match
documents against a filter written in MongoDB's query language, such as
<code>{"status": "A", "qty": {"$lt": 30}}</code>.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Levels 1 to 3 each add one
method. Level 4 adds no new method and extends what level 3 accepts.</p>
`

const source = `
<p>Level 1 is a MongoDB technical screen question posted on
<a href="https://leetcode.com/discuss/post/8445348/mongodb-sse-technical-screen-question-by-8lg4/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in August 2026 for a senior role: a JSON object whose values are strings,
lists and other objects, and a query on a key that returns the value stored
under it. The examples here use a document of the same shape, written for
this problem. The post does not say which match wins when a key appears twice;
the rule here (first in document order, depth first) is an assumption, so
ask in the real round.
<a href="https://prachub.com/interview-questions/reason-about-recursive-key-search-in-nested-json" target="_blank" rel="noreferrer">PracHub</a>
lists the same question as a technical screen, tagged senior.</p>
<p>Levels 3 and 4 are reconstructed. PracHub lists
<a href="https://prachub.com/interview-questions/evaluate-a-nested-predicate-expression-tree" target="_blank" rel="noreferrer">Evaluate a Nested Predicate Expression Tree</a>
as a MongoDB technical screen question from July 2026, with no seniority
tag. Its summary asks for a function that takes a serialized tree of
conditions and a document and says whether the document passes. The full text is locked, so the operators and
rules here are modeled on MongoDB's own query language. Level 2 is not from
a report; it is the dotted path that levels 3 and 4 need.</p>
<p>No intern report names these questions. A US intern final in early 2025
(<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW95360983.htm" target="_blank" rel="noreferrer">Glassdoor</a>)
had a 45 minute object oriented programming round. A practical, multi-part question
like this is the kind of thing that round could hold, and levels 1 and 2 are
fair game for any coding round.</p>
`

export const mongodbDocumentQuery: Problem = {
  slug: 'mongodb-document-query',
  title: 'Query Nested Documents',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Recursion', 'JSON', 'Parsing', 'Design'],
  oopFocus: [
    'Use a sentinel for "no such field" that cannot be confused with false, 0 or an empty string',
    'Write one small predicate per operator and look them up in a table',
    'Recurse on the filter for $and, $or and $nor instead of special-casing depth',
  ],
  summary:
    'Find a key anywhere in a nested JSON document, follow a dotted path, then match documents against MongoDB style filters with operators, logic and arrays.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Find a key',
      goal: 'Depth first search over objects and arrays',
      description: 'Return the value stored under a key, wherever it is in the document.',
      statement: `
<p>Implement <code>findKey(document, key)</code>. Return the value stored
under <code>key</code> anywhere in <code>document</code>, or
<code>null</code> (<code>None</code> in Python) if no field has that
name.</p>
<p>If the key appears more than once, return the first one in document
order, searching depth first:</p>
<ul>
  <li>Go through an object's fields in order. If a field's name is <code>key</code>, return its value.</li>
  <li>Otherwise, if the field's value is an object or an array, search inside it before moving on to the next field.</li>
  <li>Search an array's elements in order. Elements that are objects or arrays are searched the same way.</li>
</ul>
<ul>
  <li>Only field names match. A string value equal to <code>key</code> is not a match.</li>
  <li>The returned value can be anything, including an object, an array, <code>false</code>, <code>0</code> or an empty string.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The document has at most 1,000 values in total and is nested at most 200 levels deep.</li>
  <li>No value is <code>null</code>, and keys are never empty.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Dotted paths',
      goal: 'Walk one segment at a time',
      description: 'Follow a path like store_details.address.city, with array indexes.',
      statement: `
<p>Implement <code>getPath(document, path)</code>. Return the value at the
dotted <code>path</code> in <code>document</code>, or <code>null</code> if
the path <strong>leads nowhere</strong>.</p>
<ul>
  <li>Split <code>path</code> on <code>"."</code>. Start at the document and follow one segment at a time.</li>
  <li>On an object, a segment is a field name. The field must exist.</li>
  <li>On an array, a segment must be a whole number written in digits, such as <code>0</code> or <code>12</code>. It picks that element, counting from 0, and must be inside the array.</li>
  <li>Anything else leads nowhere: a field name on an array, a number on an object, a missing field, an index past the end, or any segment after a plain value such as a string.</li>
</ul>
<p>Unlike level 1, nothing is searched. <code>"city"</code> only finds a
field called <code>city</code> at the top level of the document.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>path</code> has 1 to 20 segments, none of them empty.</li>
  <li>Field names never contain a dot and are never made only of digits.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Filters',
      goal: 'One predicate per operator, all must hold',
      description: 'Return the documents that match a MongoDB style filter.',
      statement: `
<p>Implement <code>find(documents, query)</code>. Return the indexes of the
documents in <code>documents</code> that match <code>query</code>, in
increasing order.</p>
<p><code>query</code> is an object whose keys are paths (as in level 2) and
whose values are conditions. A document matches if <strong>every</strong>
condition holds. An empty <code>query</code> matches every document.</p>
<p>A condition is either a plain value, which means equality, or an
<strong>operator object</strong>: an object whose keys all start with
<code>$</code>. Every operator in it must hold.</p>
<ul>
  <li><code>$eq</code>: the field equals the value. A plain value is short for <code>$eq</code>.</li>
  <li><code>$ne</code>: not <code>$eq</code>. A missing field matches.</li>
  <li><code>$gt</code>, <code>$gte</code>, <code>$lt</code>, <code>$lte</code>: compare. Only two numbers or two strings compare. Anything else, including a missing field, does not match.</li>
  <li><code>$in</code>: the field equals one of the values in the array. <code>$nin</code>: not <code>$in</code>, so a missing field matches.</li>
  <li><code>$exists</code>: <code>true</code> matches if the path leads somewhere, <code>false</code> if it does not.</li>
</ul>
<p>Equality is JSON equality:</p>
<ul>
  <li>Types must match: <code>true</code> is not <code>1</code>, and <code>"12"</code> is not <code>12</code>. <code>8</code> and <code>8.0</code> are equal.</li>
  <li>Arrays are equal if they hold equal elements in the same order.</li>
  <li>Objects are equal if they have the same keys with equal values, in any order.</li>
  <li>Strings compare character by character, as they do in Python and JavaScript.</li>
</ul>
<p>In this level, a filter's path never leads to an array, except to compare
the whole array with <code>$eq</code> or a plain value.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 300 documents, each like the ones in levels 1 and 2.</li>
  <li>Operators other than the ones above never appear in this level.</li>
</ul>
`,
    },
    {
      level: 4,
      minutes: 20,
      stretch: true,
      title: 'Logic and arrays',
      goal: 'Recurse on the filter, then any element of an array',
      description: '$and, $or, $nor and $not, and fields that hold arrays.',
      statement: `
<p>Extend <code>find</code> with logic operators and with MongoDB's rule for
arrays. All level 3 rules still apply.</p>
<ul>
  <li><code>{"$and": [q1, q2, ...]}</code> matches if every <code>q</code> matches. <code>{"$or": [...]}</code> matches if at least one does. <code>{"$nor": [...]}</code> matches if none does. Each <code>q</code> is a whole query, so these nest. They can appear next to ordinary path conditions in the same object, and all of them must hold.</li>
  <li><code>{"path": {"$not": {...}}}</code> matches exactly when the operator object inside does not. So a missing field matches <code>$not</code>.</li>
  <li>When a path leads to an array, <code>$eq</code>, a plain value, <code>$gt</code>, <code>$gte</code>, <code>$lt</code>, <code>$lte</code> and <code>$in</code> match if the whole array matches, <strong>or</strong> if at least one element matches. Each operator is checked on its own, so <code>{"$gt": 80, "$lt": 85}</code> may be met by two different elements.</li>
  <li><code>$ne</code> and <code>$nin</code> stay the opposite of <code>$eq</code> and <code>$in</code>: on an array, <code>{"$ne": "db"}</code> means no element is <code>"db"</code>.</li>
  <li><code>$exists</code> does not look inside arrays.</li>
</ul>
<p>An index in a path still picks one element, as in level 2. A path never
needs to go through an array without an index.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 300 documents. <code>$and</code>, <code>$or</code> and <code>$nor</code> always hold at least one query.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: write search(value, key). On an object, check each field name, then recurse into its value. On an array, recurse into each element. Anything else has nothing inside it.',
    'The search needs to say "not found" in a way no real value can. None or null works here because values are never null, but a private sentinel object is safer and survives the follow-ups.',
    'Level 2: split on ".", then loop. Each step needs the current value to be the right kind: an object with that field, or an array with that index. Stop with "missing" the moment it is not.',
    'Level 3: keep one function per operator, holds(value, op, arg). Look the operator up in a dictionary. $ne and $nin are just "not $eq" and "not $in".',
    'Pass the "missing" sentinel into the operator functions. Most return false for it; $ne, $nin and $exists: false return true.',
    'In Python, True == 1 and isinstance(True, int) are both true. Check for bool before treating a value as a number, in equality and in comparisons.',
    'Level 4: matches(document, query) handles $and, $or and $nor by calling itself on each sub-query. For arrays, try the condition on the whole array first, then on each element.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: which match wins when a key repeats?</strong> The report does not say. Depth first in document order is the natural recursive answer; breadth first (the shallowest match) is the other reasonable one. Ask.</li>
  <li><strong>Can a value be <code>null</code>?</strong> Not here. If it could, returning <code>null</code> for "not found" would be ambiguous, which is the case for a sentinel.</li>
  <li><strong>Should a string value equal to the key count?</strong> No, only field names.</li>
  <li><strong>Level 3: what does a missing field do?</strong> It fails every operator except <code>$ne</code>, <code>$nin</code> and <code>$exists: false</code>. That is MongoDB's rule.</li>
</ul>

<h3>Level 1: depth first search</h3>
<pre><code>MISSING = object()

def search(value, key):
    if isinstance(value, dict):
        for name, inner in value.items():
            if name == key:
                return inner
            found = search(inner, key)
            if found is not MISSING:
                return found
    elif isinstance(value, list):
        for inner in value:
            found = search(inner, key)
            if found is not MISSING:
                return found
    return MISSING</code></pre>
<p>Python dicts and JavaScript objects both keep insertion order (JavaScript
moves integer-like keys first, which is why field names here never look
like numbers). O(N) time for N values, O(depth) stack. The traps are
returning on a falsy value as if it were "not found" (<code>if found:</code>
instead of <code>is not MISSING</code>), and forgetting arrays.</p>

<h3>Level 2: walk the path</h3>
<pre><code>def walk(document, path):
    current = document
    for part in path.split("."):
        if isinstance(current, dict) and part in current:
            current = current[part]
        elif isinstance(current, list) and part.isdigit() and int(part) &lt; len(current):
            current = current[int(part)]
        else:
            return MISSING
    return current</code></pre>
<p>O(length of the path). Checking the type before every step is the whole
question: <code>"version.major"</code> must not crash on a string.</p>

<h3>Level 3: a table of predicates</h3>
<pre><code>TESTS = {
    "$eq":  same,
    "$gt":  lambda v, a: ordered(v, a) and v &gt; a,
    "$gte": lambda v, a: ordered(v, a) and v &gt;= a,
    "$lt":  lambda v, a: ordered(v, a) and v &lt; a,
    "$lte": lambda v, a: ordered(v, a) and v &lt;= a,
    "$in":  lambda v, a: any(same(v, x) for x in a),
}

def apply(value, op, arg):
    if op == "$exists": return (value is not MISSING) == arg
    if op == "$ne":     return not apply(value, "$eq", arg)
    if op == "$nin":    return not apply(value, "$in", arg)
    if value is MISSING: return False
    return TESTS[op](value, arg)

def holds(value, condition):
    if is_operators(condition):          # every key starts with $
        return all(apply(value, op, a) for op, a in condition.items())
    return apply(value, "$eq", condition)</code></pre>
<p><code>same</code> is JSON equality: numbers with numbers (but never
booleans), strings with strings, lists element by element, objects key by
key. <code>ordered</code> allows only number with number and string with
string. A document is tested once per condition, so <code>find</code> is
O(documents &times; size of the query).</p>
<p>Real MongoDB compares embedded documents field by field <em>in
order</em>, so <code>{h: 14, w: 21}</code> and <code>{w: 21, h: 14}</code>
are different there. This problem ignores key order to keep equality simple.
The type rule for <code>$gt</code> and friends is MongoDB's, though: it
calls it type bracketing, so <code>{qty: {$gt: 10}}</code> never matches
the string <code>"12"</code>. MongoDB's fixed order across types is used
for sorting, not for these filters.</p>

<h3>Level 4: logic and arrays</h3>
<pre><code>def matches(document, query):
    for key, condition in query.items():
        if key == "$and":   ok = all(matches(document, q) for q in condition)
        elif key == "$or":  ok = any(matches(document, q) for q in condition)
        elif key == "$nor": ok = not any(matches(document, q) for q in condition)
        else:               ok = holds(walk(document, key), condition)
        if not ok:
            return False
    return True</code></pre>
<p>Add <code>$not</code> to <code>apply</code> as
<code>not holds(value, arg)</code>. For arrays, change the last line of
<code>apply</code>: if the test fails on the whole value and the value is an
array, try every element. Since <code>$ne</code> and <code>$nin</code> are
defined as negations, they get "no element matches" for free.</p>
<p>The per-operator rule is MongoDB's, and it surprises people:
<code>{scores: {$gt: 80, $lt: 85}}</code> matches <code>[70, 90]</code>.
MongoDB's answer is <code>$elemMatch</code>, which requires one element to
meet every condition. It is the natural next follow-up.</p>

<h3>Complexity</h3>
<ul>
  <li><code>findKey</code>: O(N) for N values in the document.</li>
  <li><code>getPath</code>: O(number of segments).</li>
  <li><code>find</code>: O(D &times; Q &times; A) for D documents, Q conditions and arrays of up to A elements.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Projection.</strong> Return only some fields of each match, given as paths.</li>
  <li><strong>Paths through arrays without an index.</strong> <code>"replicas.host"</code> over an array of objects means "the host of any replica" in MongoDB. <code>walk</code> then returns a list of candidates instead of one value.</li>
  <li><strong>Indexes.</strong> With a hash map from <code>status</code> to document ids, <code>{status: "A"}</code> skips the scan. A sorted index answers range queries. This is where the question turns into a database design conversation.</li>
  <li><strong>Validation.</strong> Reject an unknown operator or an <code>$in</code> without an array with a clear error, instead of a <code>KeyError</code>.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>if not found:</code> where you meant "not found", which loses <code>0</code>, <code>false</code>, <code>""</code> and <code>{}</code>.</li>
  <li>Python's <code>True == 1</code>, which makes <code>{"onSale": 1}</code> match <code>true</code>.</li>
  <li>Comparing <code>"12" &gt; 10</code>: a <code>TypeError</code> in Python and a silent string to number coercion in JavaScript. Check the types first.</li>
  <li><code>$ne</code> written as "the field exists and differs", which drops documents without the field.</li>
  <li>JavaScript: <code>===</code> on two objects or arrays compares references, so write a deep equality.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./mongodb-document-query.tests.json').then((module) => module.default as TestCase[]),
}
