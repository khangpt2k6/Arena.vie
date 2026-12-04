import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const aiServicenowCasePortal = defineCodebase({
  slug: 'ai-servicenow-case-portal',
  title: 'AI Round: Support Case Portal',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['servicenow'],
  category: 'ai',
  group: 'codebase',
  topics: ['Codebase', 'AI-assisted', 'Reviewing AI output', 'Access control', 'Security'],
  oopFocus: [
    "Checking an assistant's summary claim by claim against the code and the tests",
    'Fixing a data leak, unsafe input handling and a made up helper with the functions the package already has',
    "Building an export from a spec and catching an assistant's unsafe defaults",
  ],
  source: `
<p>Built from the prep guide a ServiceNow recruiter sends before a Summer 2027
intern final (December 2026). The final is three rounds back to back: a 30
minute manager round, then two 45 minute technical rounds with different
interviewers. The first technical round is "an AI-enabled exercise" that
"shows how you check AI output and make decisions when using it". The second
is coding without AI. For the AI round the guide says to prompt clearly,
evaluate the output, and look for errors, security risks and hallucinations,
and to write tests for your solutions. Interviewers rate five areas: applied
problem solving with AI, systems and customer thinking, collaboration and
adaptability, ethical judgement, and learning ability.</p>
<p>The guide does not say what the task is, and no candidate report of this
round was found by early December 2026. Three public sources point the same
way. ServiceNow's Summer 2027 AI Engineering intern posting describes the job
as using AI coding assistants "while critically evaluating AI-generated
output for correctness and security", writing comprehensive tests, and
reviewing code "including AI-generated code". Its hiring policy
(careers.servicenow.com) bans AI in interviews unless it asks you "to use a
specific AI tool in the context of a coding exercise". And HackerRank, which
ServiceNow interviews on, documents AI-assisted interviews
(support.hackerrank.com): the interviewer sees your prompts and the
assistant's answers as you work, and both go into the report. On a single
file question its assistant is guarded and will not write a whole solution.
On a repository question it has a plan mode and an agent mode that edits
files and runs commands. One October 2026 report (prachub.com) describes a
ServiceNow code review round in HackerRank on a prepopulated refactoring
kata.</p>
<p>So the shape here is a reading of those sources, not a leaked question:
one stage where the AI output is already on the table and you review it, one
where you produce it yourself and check it. The domain is a support portal
because cases, work notes and response targets are what ServiceNow sells. The
repository and its defects are this site's own. It is sized for an intern
loop: two stages in 45 minutes.</p>
`,
  summary:
    'Two stages in a customer support portal with an assistant you can chat with or hand small tasks as an agent: review a search feature another assistant drafted and fix what its confident summary gets wrong, then build a CSV export and check your own assistant the same way.',
  hints: [
    'Stage 1: read ASSISTANT_NOTES.md as a list of claims. For each line, find the code that makes it true and the test that would fail if it were not. Two of the tests it mentions do less than it says.',
    'Stage 1: run python main.py --user maya --search invoices. Maya is a customer. access.py has two functions, and the draft imports one of them.',
    'Stage 1: search for $4.50, then for (should. The README says plain text. Look at what the draft does with the text before it compares anything.',
    'Stage 1: no test passes overdue=True. Run python main.py --user sam --search reader --overdue, read the last line of the traceback, then open desk/sla.py.',
    'Stage 1: the loop stops after limit hits in the order the cases were opened, and sorts what it has afterwards. Open five matching cases a minute apart and ask for two.',
    'Stage 2: csv.writer on an io.StringIO does the quoting for you. The count is len(visible_comments(user, case)), and iso() already prints UTC.',
    'Stage 2: export_cases is handed every case in the store, so it has to call can_view itself. The quote goes in front of a title that starts with one of FORMULA_STARTS, and str.startswith takes a tuple. Leave "5-1=4" alone.',
  ],
  editorial: `
<p>This round is about the half of working with an assistant that an
interviewer can watch: what you do with its output. In stage 1 the output is
already written. In stage 2 you ask for it yourself. The move is the same in
both: treat every claim as unproven until a test or a run shows it.</p>

<h3>Stage 1: the summary is a checklist</h3>
<p>Go through <code>ASSISTANT_NOTES.md</code> line by line and look for the
code behind each claim. Three claims hold: results go through
<code>can_view</code>, the input is validated, and <code>Portal.search</code>
is wired. Say so out loud. A review that only lists faults reads as a guess.
Four claims do not hold.</p>
<ul>
  <li><strong>"Work notes stay hidden from customers."</strong>
  <code>_match</code> walks <code>case.comments</code>, every comment there
  is. A customer who searches for <code>invoices</code> gets their own case
  back with the agent's note about unpaid invoices as the snippet. The case
  filter is right, so the leak is easy to miss: the customer may see the case,
  just not that part of it. <code>visible_comments(user, case)</code> is
  already in <code>access.py</code> and the case page already uses it. The
  test named for this searches for a word in the title and compares
  <code>matched</code> with a value the code never produces, so it cannot
  fail.</li>
  <li><strong>"Compiled into a regular expression."</strong> The search text
  is something a user typed, and the draft runs it as a pattern.
  <code>$4.50</code> finds nothing, because <code>$</code> means end of line.
  <code>(should</code> raises <code>re.error</code>, which is not a
  <code>DeskError</code>, so the user gets a 500. <code>.*</code> matches
  every case, and a pattern with nested repeats can hold a CPU for minutes.
  Compare <code>casefold()</code> strings with <code>in</code>, or pass the
  text through <code>re.escape</code>.</li>
  <li><strong>"Reuses the existing SlaPolicy.is_breached()."</strong> There is
  no such method. <code>is_overdue</code> is the real one. The line only runs
  when <code>overdue=True</code>, and no test passes that, although the
  summary lists the overdue filter as covered. A made up name fails loudly the
  first time it runs, so the defence is to run every branch once.</li>
  <li><strong>"The scan stops as soon as limit hits are found."</strong> It
  stops in the order the cases were opened and sorts what it has afterwards.
  With five matches and a limit of two you get the two oldest cases, newest of
  those first. Order everything, then cut. The speed claim is also wrong: with
  few matches the loop reads every case anyway.</li>
</ul>
<p>Write one failing test per defect before you touch the code. The reference
solution keeps them in <code>tests/test_search_review.py</code>.</p>
<p>Fixes that look right and are not:</p>
<ul>
  <li>Skipping <code>internal</code> comments for everybody. Agents search
  work notes all day, and the hidden tests ask for that.</li>
  <li>Catching <code>re.error</code> and raising <code>BadRequest</code>. The
  500 is gone, and <code>$4.50</code> still finds nothing.</li>
  <li>Writing your own <code>now &gt; due</code> in the search. The rule is
  <code>&gt;=</code> and only for open cases, and it already lives in
  <code>SlaPolicy</code>.</li>
</ul>

<h3>Stage 2: your assistant gets the same review</h3>
<p>Share the stage 2 section, <code>export.py</code>, <code>access.py</code>
and <code>timefmt.py</code>. An assistant that cannot see the helpers writes
its own. Then check what comes back against the spec, line by line:</p>
<ul>
  <li><code>",".join(...)</code> instead of the <code>csv</code> module. The
  first title with a comma shifts every column after it.</li>
  <li>No <code>can_view</code>, because "the portal already checks".
  <code>export_cases</code> is handed every case in the store.</li>
  <li><code>len(case.comments)</code>. The count tells a customer how many
  work notes their case has.</li>
  <li><code>datetime.fromtimestamp(seconds)</code> with no time zone. It
  passes on a machine set to UTC and is hours off anywhere else.
  <code>iso()</code> is there for this.</li>
  <li>No formula guard, or one that strips the character, or one applied to
  every cell. The spec says a quote in front, on titles that start with one of
  four characters.</li>
</ul>

<h3>What the interviewer is rating</h3>
<p>ServiceNow's guide names five areas. In a round like this they look like
this:</p>
<ul>
  <li>Applied problem solving with AI: small, specific prompts, and a check
  after each answer. You decide what is done, not the assistant.</li>
  <li>Systems and customer thinking: say who each defect hurts. The shop
  whose unpaid invoices show up in its own search results, the agent whose
  page returns a 500, the owner who opens the export in a spreadsheet.</li>
  <li>Collaboration and adaptability: think out loud, and when the
  interviewer hints, try the hint before you defend your plan.</li>
  <li>Ethical judgement: keep customer records out of prompts, say plainly
  which lines the assistant wrote and what you verified, and do not call
  something done that you have not run.</li>
  <li>Learning ability: when the assistant is wrong, say what you would ask
  differently next time.</li>
</ul>
<p>HackerRank publishes one scale for AI use, the one its automated
interviewer reports on: framing, steering and judging, each from 1 to 5. A
human interviewer's scorecard is not public, but the scale shows what the
platform thinks good looks like. The bottom is a candidate who
"accepts output unread". The top is one who breaks the task down before
delegating and "rejects and rewrites plausible but incorrect output". Stage 1
is practice for the last of those: the draft is plausible, and four parts of
it are incorrect.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'ASSISTANT_NOTES.md', 'desk/search.py'],
})
