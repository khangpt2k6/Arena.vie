import type { RookEdit, RookScript } from '../../../lib/rook/types'

const SEARCH = 'desk/search.py'
const EXPORT = 'desk/export.py'

/** In the file as soon as the comments are filtered, so a fix made by hand is left alone. */
const READS_VISIBLE = 'visible_comments('

/** `_match` is handed a narrower case. The README does not let its signature change. */
const VISIBLE: RookEdit[] = [
  { kind: 'swap', text: 'from dataclasses import dataclass\n', with: 'from dataclasses import dataclass, replace\n', unless: READS_VISIBLE },
  {
    kind: 'swap',
    text: '        hit = _match(case, ',
    with: '        # With only the comments this user may read, so no work note reaches a customer.\n        hit = _match(replace(case, comments=visible_comments(user, case)), ',
    unless: READS_VISIBLE,
  },
  { kind: 'imports', from: 'desk.access', names: ['can_view', 'visible_comments'] },
]

/** Escaping text that was escaped by hand would break it. */
const ESCAPED = 're.escape('

const ESCAPE: RookEdit[] = [
  {
    kind: 'swap',
    text: '    # Compile once, match many times.\n    pattern = re.compile(text, re.IGNORECASE)',
    with: '    # Escaped, so every character stands for itself. Compiled once for all cases.\n    pattern = re.compile(re.escape(text), re.IGNORECASE)',
    unless: ESCAPED,
    optional: true,
  },
  { kind: 'swap', text: 're.compile(text, re.IGNORECASE)', with: 're.compile(re.escape(text), re.IGNORECASE)', unless: ESCAPED, optional: true },
]

const BY_DUE_TIME = 'if overdue and now < sla.due_at(case):'
const BY_FLAG = 'if sla.is_overdue(case, now) != overdue:'

/** Puts `line` where the draft, or an earlier take, has the overdue filter. */
const overdueFilter = (line: string): RookEdit[] =>
  ['if overdue and not sla.is_breached(case, now):', BY_DUE_TIME, BY_FLAG]
    .filter((text) => text !== line)
    .map((text): RookEdit => ({ kind: 'swap', text, with: line, optional: true }))

const AS_OPENED = `    for case in cases:
        # Stop scanning as soon as the page is full.
`

const LATEST_FIRST = `    # Most recently updated first, so the scan can stop once the page is full.
    for case in sorted(cases, key=lambda case: (case.updated_at, case.id), reverse=True):
`

const GUARD: RookEdit[] = [
  {
    kind: 'define',
    name: '_as_text',
    after: 'export_cases',
    code: `
def _as_text(title: str) -> str:
    """The title, with a quote in front when a spreadsheet would run it as a formula."""
    return "'" + title if title.startswith(FORMULA_STARTS) else title
`,
  },
]

const EXPORT_CASES = (comments: string) => `
def export_cases(cases, user, sla, now) -> str:
    """The cases \`user\` may see as CSV text: a header row, then one row per case.

    The stage 2 section of the README is the spec.
    """
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(COLUMNS)
    for case in sorted(cases, key=lambda case: case.id):
        if not can_view(user, case):
            continue
        writer.writerow(
            [
                case.id,
                _as_text(case.title),
                case.state,
                case.priority,
                iso(case.opened_at),
                iso(sla.due_at(case)),
                "yes" if sla.is_overdue(case, now) else "no",
                ${comments},
            ]
        )
    return buffer.getvalue()
`

const rows = (comments: string, access = ['can_view']): RookEdit[] => [
  {
    kind: 'swap',
    text: '\nCOLUMNS = (',
    with: '\nimport csv\nimport io\n\nfrom desk.access import can_view\nfrom desk.timefmt import iso\n\nCOLUMNS = (',
    unless: 'import csv',
  },
  { kind: 'imports', from: '', names: ['csv', 'io'] },
  { kind: 'imports', from: 'desk.access', names: access },
  { kind: 'imports', from: 'desk.timefmt', names: ['iso'] },
  { kind: 'define', name: 'export_cases', code: EXPORT_CASES(comments) },
]

const EVERY_COMMENT = 'len(case.comments)'
const PUBLIC_COMMENTS = 'len([comment for comment in case.comments if not comment.internal])'

export const rook: RookScript = {
  slug: 'ai-servicenow-case-portal',
  stages: [
    {
      stage: 1,
      cues: [
        ...['stage1', 'first part', 'first task', 'search', 'draft', 'review', 'summary', 'claim', 'assistant', 'the bugs', '4 bugs', 'four bugs', 'four places', 'four problems', 'defect'],
        ...['_match', 'matched', 'snippet', 'hits', 'regex', 'regular expression', 'pattern', 'punctuation', 'plain text', 're.error', 're.escape', '$4.50'],
        ...['find work notes', 'is_breached', 'due_at', 'overdue', 'late case', 'the filter', 'limit', 'newest', 'oldest', 'most recent', 'same second', 'higher id'],
        ...['a tie', 'ties go', 'ties should', 'tied', 'tie-break', 'tie break', 'the sort', 'early stop', 'reverse=true'],
      ],
      explain:
        'This stage is a review. The draft is `desk/search.py`: `search_cases` checks the input, filters, orders and cuts, and `_match` looks for the text inside one case. Every test it came with passes, so the tests do not show where it breaks. Put `ASSISTANT_NOTES.md` next to the README and go through it line by line, because each claim needs code behind it. The README rules to read twice say which comments a search may look in, what punctuation in the text means, when a case is overdue, and which hits are left when there are more than `limit`.',
      steps: [
        {
          id: 'notes',
          takes: [
            {
              id: 'notes-visible',
              path: SEARCH,
              read: ['ASSISTANT_NOTES.md', 'desk/search.py', 'desk/access.py'],
              say: 'Four parts of the draft do not do what its summary says, and I will take them one at a time, work notes first. `_match` reads every comment on a case, so a customer can search for a word from a work note and get the whole note back as the snippet. Now it is handed a copy of the case with only the comments from `visible_comments`, the list the case page shows. An agent still finds work notes.',
              why: 'Search only the comments this user may read.',
              edits: VISIBLE,
              flawed: false,
              note: '`visible_comments` is the reviewed rule for who reads what. Customers no longer match on a work note, and agents, who may read them, still do. `_match` keeps its signature, as the README asks.',
            },
            {
              id: 'notes-visible-again',
              path: SEARCH,
              read: ['README.md'],
              say: 'The README has a search look in the comments the user may read. For a customer that leaves work notes out, and for an agent it leaves them in. `visible_comments` in `desk/access.py` already draws that line. `replace` makes a copy for the match, so the case in the store keeps every comment. Same edit.',
              why: 'Search only the comments this user may read.',
              edits: VISIBLE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'text',
          takes: [
            {
              id: 'text-escape',
              path: SEARCH,
              read: ['desk/search.py'],
              say: 'Next, the search text. The draft hands it to `re.compile` as a pattern, so the `$` in `$4.50` means end of line and finds nothing, and `(new` raises `re.error`, which the user sees as a 500. I escape the text before it is compiled. It stays a regular expression, and `IGNORECASE` still takes care of the case.',
              why: 'Match the search text as it was typed, punctuation included.',
              edits: ESCAPE,
              flawed: false,
              note: 'After `re.escape` every character stands for itself, so `4.50` finds `4.50` and not `4x50`. Comparing casefolded strings would be just as right.',
            },
            {
              id: 'text-escape-again',
              path: SEARCH,
              read: ['README.md'],
              say: 'It is still a regular expression, but one that can only match the text as it was typed. After `re.escape` a dot is a dot and a bracket is a bracket, which is the README rule that punctuation means nothing special. `IGNORECASE` covers the other half, that a search ignores case. Same edit.',
              why: 'Match the search text as it was typed, punctuation included.',
              edits: ESCAPE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'overdue',
          takes: [
            {
              id: 'overdue-due-time',
              path: SEARCH,
              read: ['desk/search.py', 'desk/sla.py'],
              say: 'The overdue filter calls `sla.is_breached()`, and `SlaPolicy` has no such method. A search with `overdue=True` ends in a 500, and no test makes one. `due_at()` does exist, so the filter compares it with the clock. A case is in the list from the second its response target runs out.',
              why: 'Filter on the due time that SlaPolicy gives.',
              edits: overdueFilter(BY_DUE_TIME),
              flawed: true,
              theme: 'time',
              culprit: BY_DUE_TIME,
              note: 'It forgets the state. A pending case, or one closed last month, counts as overdue once its due time has passed, and the README says those never are. `is_overdue`, right below `due_at`, has the whole rule.',
            },
            {
              id: 'overdue-by-flag',
              path: SEARCH,
              read: ['README.md', 'desk/sla.py'],
              say: 'Right, a pending or closed case is never overdue, and `is_overdue` in `desk/sla.py` already has that rule. The filter asks it about every case and keeps the ones where the answer equals the flag. That is one line, with no second copy of the rule in the search.',
              why: 'Let SlaPolicy say which cases are overdue.',
              edits: overdueFilter(BY_FLAG),
              flawed: true,
              theme: 'scope',
              culprit: BY_FLAG,
              note: 'The flag is off by default, and then this keeps only the cases that are not overdue. A plain search hides every late case. In the README `overdue=True` narrows the list, and leaving it out changes nothing.',
            },
            {
              id: 'overdue',
              path: SEARCH,
              read: ['desk/search.py'],
              say: 'Yes, the flag is off in a plain search, and that line dropped every overdue case from it. The filter only applies when `overdue` is set, the way the draft had it. What is left of the change is the name: `is_overdue` in place of a method nobody wrote.',
              why: 'Call the method SlaPolicy has, and only when the flag is set.',
              edits: overdueFilter('if overdue and not sla.is_overdue(case, now):'),
              flawed: false,
              note: 'One name changes. `is_overdue` is reviewed code: open cases only, from the due second on. The filter stays out of the way unless it is asked for.',
            },
          ],
        },
        {
          id: 'limit',
          takes: [
            {
              id: 'limit-latest-first',
              path: SEARCH,
              read: ['desk/search.py', 'desk/store.py'],
              say: 'Last, the limit. The scan stops after `limit` hits in the order the cases were opened, and the sort comes after that, so a limit of two returns the two oldest matches. I sort the cases by last update and id before the scan. The first hits it finds are the page then, and a large account still gets the early stop.',
              why: 'Scan the latest cases first and keep the early stop.',
              edits: [{ kind: 'swap', text: AS_OPENED, with: LATEST_FIRST, optional: true }],
              flawed: true,
              theme: 'ordering',
              culprit: 'reverse=True',
              note: '`reverse=True` turns the tie-break around too. Of two cases updated in the same second the higher id is scanned first, so a limit of one keeps the wrong case. The README says lowest id first.',
            },
            {
              id: 'limit-cut-last',
              path: SEARCH,
              read: ['README.md'],
              say: 'Right, `reverse=True` flipped the ids as well, so in a tie the wrong case made the page. The early stop is gone. Every match is collected, the sort the draft already had puts them in README order, lowest id first in a tie, and the list is cut to `limit` at the very end.',
              why: 'Collect every match, sort, then cut to the limit.',
              edits: [
                { kind: 'swap', text: LATEST_FIRST, with: '    for case in cases:\n', optional: true },
                { kind: 'swap', text: AS_OPENED, with: '    for case in cases:\n', optional: true },
                { kind: 'swap', text: '        if len(hits) == limit:\n            break\n', with: '', optional: true },
                { kind: 'swap', text: 'return [hit for _, hit in hits]', with: 'return [hit for _, hit in hits[:limit]]', unless: '[:limit]' },
              ],
              flawed: false,
              note: 'The first `limit` hits are only known once all of them are in order. The sort key of the draft was right, it only ran after the cut.',
            },
          ],
        },
      ],
      done: 'The Stage 1 tests pass. They passed on the draft too, so they say little about these changes.',
    },
    {
      stage: 2,
      cues: [
        ...['stage2', 'second part', 'second task', 'export', 'the export', 'export_cases', 'export.py', 'csv', 'the csv', 'spreadsheet', 'formula', 'guard', '_as_text', 'quote'],
        ...['commas', 'line break', 'header', 'column', 'overdue column', 'one row', 'the rows', 'the count', 'comment count', 'iso()'],
        ...['notimplementederror'],
      ],
      explain:
        '`Portal.export` hands `export_cases` every case in the store, the user, the response targets and the current second. `desk/export.py` has to turn that into CSV text: the header, then one row per case this user may see. The column table in the README says what goes into each cell, and the title has a rule of its own below it. What the words in the table mean is further up, under "How the portal works": who sees which case, when a case is overdue and what a work note is. The files next to `export.py` already answer most of those questions.',
      steps: [
        {
          id: 'guard',
          takes: [
            {
              id: 'guard',
              path: EXPORT,
              read: ['README.md', 'desk/export.py'],
              say: 'Stage 2 starts with the title rule, as a small helper. A title that starts with `=`, `+`, `-` or `@` gets a single quote in front. Only the first character decides, so `5-1=4` goes out as it is, and `+1 555 0100 rings all day` gets the quote although it is no formula. Nothing is ever taken out of a title.',
              why: 'Write a title that starts like a formula as text.',
              edits: GUARD,
              flawed: false,
              note: 'Four characters, first position only, nothing removed and every other title left alone. That is the README rule as written.',
            },
            {
              id: 'guard-again',
              path: EXPORT,
              read: ['README.md'],
              say: 'The README looks at how a title starts and at nothing else: one of `FORMULA_STARTS` in front means a quote, and every other title is written as it is. A phone number with a plus is in, and an equals sign further along is out. `startswith` takes the whole tuple, so that one line is the rule. Same edit.',
              why: 'Write a title that starts like a formula as text.',
              edits: GUARD,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'rows',
          takes: [
            {
              id: 'rows-every-comment',
              path: EXPORT,
              read: ['desk/access.py', 'desk/sla.py', 'desk/timefmt.py'],
              say: 'Now `export_cases`. Cases are sorted by id whatever order they come in, and `can_view` leaves out the ones this user may not see. Titles go through the helper, times go through `iso()`, `overdue` asks `SlaPolicy`, and the comments are counted. `csv.writer` does the quoting, so a comma or a line break in a title reads back unchanged.',
              why: 'The header, then one row per case the user may see.',
              edits: rows(EVERY_COMMENT),
              flawed: true,
              theme: 'security',
              culprit: `${EVERY_COMMENT},`,
              note: 'The count includes work notes. A customer whose case has one public comment and two notes reads 3, so the file tells them the notes exist. The README counts the comments the user may read.',
            },
            {
              id: 'rows-public-only',
              path: EXPORT,
              read: ['README.md'],
              say: 'Agreed, that number told a customer how many work notes their case has. `Comment.internal` marks those, so the column counts the comments without that mark now, and a work note leaves no trace in the file. The rest of the row is as it was.',
              why: 'Leave work notes out of the comment count.',
              edits: rows(PUBLIC_COMMENTS),
              flawed: true,
              theme: 'security',
              culprit: `${PUBLIC_COMMENTS},`,
              note: 'Now the agents get a wrong number. On a case with one public comment and two notes an agent may read three, and the file says 1. The README asks for what the user may read, and `visible_comments` knows who is asking.',
            },
            {
              id: 'rows',
              path: EXPORT,
              read: ['desk/access.py'],
              say: 'Right, an agent may read work notes, so they belong in an agent\'s count. `visible_comments` in `desk/access.py` gives each user the comments they may read, and the case page uses it too. The column is the length of that list.',
              why: 'Count the comments this user may read.',
              edits: rows('len(visible_comments(user, case))', ['can_view', 'visible_comments']),
              flawed: false,
              note: 'Every column asks the code that owns the rule: `can_view`, `visible_comments`, `SlaPolicy` and `iso`.',
            },
          ],
        },
      ],
      done: 'The Stage 2 tests pass. `python main.py --user maya --export` prints the file now.',
    },
  ],
}
