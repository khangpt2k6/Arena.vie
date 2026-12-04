# Support Case Portal

You are given the back end of a small customer support portal. Shops that use
a point of sale product open cases, agents on the support team answer them,
and every case has a response target that depends on its priority.

Last sprint a teammate asked a coding assistant to add case search. The draft
is in `desk/search.py`, the assistant's own summary of it is in
`ASSISTANT_NOTES.md`, and every test it came with passes. Nobody has reviewed
it. Stage 1 is that review. In stage 2 you build the CSV export with an
assistant of your own, and check its work the same way.

There are two stages. Do them in order.

## Working with the assistant

The assistant panel has two modes. Chat reads the files you share and answers;
it cannot edit files or run commands. Agent reads files, runs `pytest` and
proposes whole-file edits, and an edit lands only when you press Accept.

- Read what an assistant wrote the way you would read a stranger's pull
  request. Three things go wrong most often: plain errors, security risks,
  and hallucinations, which are code or claims about things that do not exist.
- A summary is a list of claims, not evidence. Check each line of it against
  the code. "Tested" means a test that fails when the behaviour breaks.
- Before you fix something, write a test that shows it. Run `pytest` after
  every change.
- Give the agent one small task at a time, with the README section it needs.
  Read every diff before you accept it.
- Share code and this README with the assistant. The records in `data/` stand
  in for real customers' cases, so keep them out of your prompts. Make up an
  example instead.
- Be ready to explain every line you keep, and to say what you rejected and
  why. This README and the docstrings are the spec. If the assistant and the
  spec disagree, the spec wins.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
pytest                                        # every visible test
pytest -k stage1                              # one stage at a time
python main.py                                # two sample searches
python main.py --user maya --search reader    # search as anyone, for anything
python main.py --user sam --search reader --overdue
python main.py --user maya --export           # the CSV export (stage 2)
```

`main.py` knows six users: `maya` and `leo` (Harbor Coffee), `nadia` (Pine
Street Dental), `tomas` (Lumen Bikes), and the agents `sam` and `priya`.

## Project layout

| Path | What it holds |
| --- | --- |
| `ASSISTANT_NOTES.md` | the assistant's summary of its search draft |
| `config/sla.json` | minutes to respond, by priority |
| `data/cases.json` | the sample cases `main.py` loads |
| `desk/app.py` | `build_portal()`: the portal wired from the config |
| `desk/portal.py` | `Portal`: the calls the portal's pages make |
| `desk/access.py` | `can_view()`, `visible_comments()`: who may see what |
| `desk/sla.py` | `SlaPolicy`: `due_at()`, `is_overdue()` |
| `desk/search.py` | `search_cases()`, `Hit`: the assistant's draft (stage 1) |
| `desk/export.py` | `export_cases()`: yours to write (stage 2) |
| `desk/store.py`, `models.py` | `CaseStore`; `User`, `Case`, `Comment` |
| `desk/timefmt.py` | `iso()`: a clock second as UTC text |
| `desk/clock.py`, `errors.py` | `ManualClock`; every error with its HTTP status |

## How the portal works

Time is whole seconds from an injected clock. Nothing reads the wall clock.

A user is a customer or an agent. A customer belongs to one account, the shop
they work for, and sees that account's cases and no others. An agent sees
every case. To a customer, a case of another account does not exist: asking
for it answers `CaseNotFound` (404), never `Forbidden`.

A case has a title, a description, a priority from 1 (most urgent) to 4, a
state (`open`, `pending` or `closed`) and comments. A comment marked
`internal` is a work note. Work notes are the support team talking to itself,
and a customer must never read one, in any form, on any page.

A case's response target runs out `response_minutes` after it was opened. An
open case is overdue from that second on. A pending or closed case is never
overdue.

Every error the portal raises on purpose is a `DeskError` with a `status`
(HTTP) and a `code` (the class name). Any other exception that escapes a call
is a bug, and the user sees a 500.

## Stage 1: review the assistant's draft

`Portal.search(user, text, *, state=None, overdue=False, limit=20)` returns a
list of `Hit`. This is what it has to do:

- It only returns cases the user may see.
- `text` is trimmed, then looked for as plain text, ignoring case, inside the
  title, the description and the comments the user may read. Punctuation
  means nothing special: a search for `$4.50` finds the cases that say
  `$4.50`, and only those.
- A case shows up once. `matched` says where the text was found first:
  `"title"`, then `"description"`, then `"comment"` with comments taken oldest
  first. `snippet` is the whole text found there.
- `state` keeps the cases in that state. `overdue=True` keeps the cases that
  are overdue right now.
- Hits come most recently updated first. Cases updated in the same second go
  lowest id first. The caller gets at most `limit` hits, and they are the
  first `limit` of that order.
- `BadRequest` for trimmed text shorter than 2 characters, an unknown state,
  or a limit outside 1 to 50.

The draft breaks this spec in four places, and its summary describes all four
as working. Find them, show each one with a test, and fix them in
`desk/search.py`. The rest of the package is reviewed code. Use what it
already offers instead of writing a second copy.

## Stage 2: build the export

`Portal.export(user)` returns CSV text. It already calls `export_cases()` in
`desk/export.py`, which is yours to write.

- The first row is the header, `COLUMNS`. After it comes one row per case the
  user may see, lowest id first, whatever order the cases arrive in. With no
  cases the export is the header alone.
- Write the rows with the `csv` module, so that a title with a comma, a quote
  or a line break reads back unchanged.

| Column | Value |
| --- | --- |
| `id` | the case id |
| `title` | the title, see the rule below |
| `state` | `open`, `pending` or `closed` |
| `priority` | 1 to 4 |
| `opened` | when it was opened, through `iso()` |
| `due` | when its response target runs out, through `iso()` |
| `overdue` | `yes` or `no`, at the moment of the export |
| `comments` | how many comments the user may read |

Customers open this file in a spreadsheet, and a spreadsheet runs any cell
that starts with `=`, `+`, `-` or `@` as a formula. A case title is typed by
whoever opened the case, so it cannot be trusted. A title that starts with one
of `FORMULA_STARTS` is written with a single quote `'` in front of it, which
makes the spreadsheet show it as text. Every other title is written as it is.

## Rules

- Do not change the signatures of existing functions and classes.
- You may add tests and strengthen weak ones. The grade comes from a hidden
  suite, so a test you edit cannot change it.
- Standard library only. Time comes from the injected clock.

## How you are graded

Hidden tests call the portal as customers and as agents: what a search may
and may not reveal, odd search text, the overdue boundary, order and limit,
then the export's rows, quoting, formula guard and counts. The tests in
`tests/` are a subset, and some of the assistant's are weaker than they look.
