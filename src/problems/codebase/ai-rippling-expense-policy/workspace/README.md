# Expense Policy

You are given the policy service of a company spend tool. Employees submit
expenses from trips and from day to day work. The policy in `config/` flags
the ones that break a rule, and a report adds up spend in USD per trip and per
employee.

There are three stages. Do them in order. Each stage's tests assume the
earlier stages are done.

## Working with the assistant

The assistant panel has two modes. Chat reads the files you share and answers;
it cannot edit files or run commands. Agent reads files, runs `pytest` and
proposes whole-file edits, and an edit lands only when you press Accept.

- Share only what the question needs: the failing test, the code it calls and
  the relevant README section. This usually works better than sharing everything.
- Give the agent one small task at a time, and read every diff before you
  accept it. Never let it edit the tests to make them pass.
- Paste in only the code you decide to keep, and read it before you run it.
- Run `pytest` after every change. A stage is done when its tests pass, not
  when the code looks right.
- Be ready to explain any line the assistant wrote, and why it is in that
  file. This README is the spec. If the assistant and the README disagree, the
  README wins.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
pytest                                   # every visible test
pytest -k stage1                         # one stage at a time
python main.py                           # the March report
python main.py --policy config/policy_v2.json
```

## Project layout

| Path | What it holds |
| --- | --- |
| `main.py` | loads everything and prints the report |
| `config/policy.json` | the policy: one entry per rule |
| `config/policy_v2.json` | finance's next policy, which needs stage 3 |
| `config/rates.json` | USD per unit of each currency, as strings |
| `data/` | the March expenses and trips |
| `expenses/models.py` | `Expense`, `Trip`, `Violation` |
| `expenses/money.py` | cents helpers: parsing, rounding, converting, formatting |
| `expenses/currency.py` | `Rates`, `load_rates()` |
| `expenses/registry.py` | `register`, `build_rule`: which class builds each kind |
| `expenses/rules.py` | `Rule`, `ExpenseRule` and the rules about one expense |
| `expenses/trip_rules.py` | `TripRule` and the rules about a whole trip |
| `expenses/policy.py` | `Policy.evaluate()`, `load_policy()` |
| `expenses/report.py` | trip summaries, employee totals, the printed report |
| `expenses/errors.py` | every error the service raises |
| `tests/` | visible tests, named by stage |

## Money

All money is whole cents in an `int`. An expense keeps the currency it was
paid in. `Rates.to_usd` turns its amount into USD cents: amount times the rate
in `config/rates.json`, rounded half up to the cent (`2.5` becomes `3`). Each
expense is converted on its own, before anything is added up. Do not use
Python's `round()`: it rounds halves to the even neighbour.

## How the policy works

Each entry in a policy file has an `id`, a `kind`, the kind's own fields and
an optional `message`. A limit is a dollar string, and an amount over a limit
means strictly more than it.

| Kind | Flags | Fields |
| --- | --- | --- |
| `amount_over` | an expense over `limit` in USD | `limit`, optional `category` |
| `category_in` | an expense in one of `categories` | `categories` |
| `merchant_in` | an expense at one of `merchants`, ignoring case | `merchants` |
| `on_weekend` | an expense dated on a Saturday or a Sunday | none |
| `outside_trip` | a trip expense dated outside the trip | none |
| `trip_total_over` | a trip whose expenses add up to over `limit` | `limit` |
| `daily_meal_cap` | a trip day whose meals go over its cap (stage 2) | `limit`, optional `category` |

The first four are `ExpenseRule`s, checked one expense at a time by
`flags(expense, usd_cents)`. The other three are `TripRule`s, checked by
`check_trip(trip, expenses, usd)`. Each kind is a class registered under its
name with `@register` in `registry.py`. The loader builds every entry with
`build_rule`, which turns anything wrong with an entry into a `PolicyError`
whose `rule_id` is the entry's id.

`Policy.evaluate` already returns violations in this order:

1. Expense rules first: expenses in the order they were submitted, and for
   each expense the rules that flag it, in policy order.
2. Then trip rules: trips in the order given, and for each trip its rules in
   policy order, each rule's violations in the order it returns them.

## Stage 1: fix a report bug

> Finance converted every London receipt by hand at the rates in
> `config/rates.json`, each one half up to the cent, and got $2,446.80 for
> trip T-2. The report says $2,446.75. Chicago (USD) and Toronto (CAD) match
> to the cent.

`test_stage1_london_trip_total_matches_finance` reproduces it. Fix the bug at
its cause, not where it shows up. Every rule reads amounts the same way the
report does, so a patch in `report.py` does not count as a fix.

## Stage 2: finish the daily meal cap

`DailyMealCap` in `trip_rules.py` is partly written: `from_config` works and
the rule is already in `config/policy.json`. Implement `day_cap` and
`check_trip`. `Trip.days()`, `Trip.contains()`, `percent_of` and
`TripRule.violation` are already written for them to use.

`day_cap(trip, day) -> int`

- A day in the middle of a trip gets the full `limit_cents`.
- The first and the last day are travel days and get 75% of it, rounded half
  up. A one day trip gets 75% once.

`check_trip(trip, expenses, usd) -> list[Violation]`

- Only expenses in the rule's `category` count.
- Convert each meal with `usd(expense)`, then add up each day.
- A day is over when its total is more than its cap. A total equal to the cap
  is fine.
- Meals dated outside the trip are ignored here. `outside_trip` flags them.
- One violation per day that is over, first day first: `expense_id` is
  `None`, `day` is the date, `amount_cents` is the day's total,
  `limit_cents` is the day's cap and `message` is the rule's message.

## Stage 3: composite rules

Finance wrote `config/policy_v2.json`. It uses two new kinds, `all` and
`any`, that combine other rules. Add them so the file loads and is checked.

1. An `all` rule flags an expense when every child flags it, and an `any` rule
   when at least one does. The children are listed under `"rules"`. They are
   entries like any other, without an `id`, and a child can be an `all` or
   `any` rule itself, to any depth.
2. A composite is an expense rule. It is checked where the config puts it,
   like any other rule, and gives at most one violation per expense, under its
   own id. Its children never report on their own.
3. That violation's `amount_cents` is the expense in USD and `limit_cents` is
   `None`. Its `message` is the entry's `"message"`. Without one, it is
   `all of (` or `any of (`, the children's messages joined by `; `, then
   `)`, for example `all of (meals over $40.00; spent on a weekend)`.
4. Bad config raises `PolicyError`, and its `rule_id` is the id of the top
   level rule however deep the problem is. That covers a missing or empty
   `"rules"` list, a child that is not an object, a child of an unknown kind
   or with bad fields, and a child that is a trip rule.
5. Do not change the existing rule classes. A kind registered later, by any
   module, must work as a child without touching your code again, and
   `load_policy` must know `all` and `any` without the caller importing
   anything new.

Once this works, `python main.py --policy config/policy_v2.json` prints the
new report. Be ready to say how long `evaluate` takes in terms of expenses,
rules and trip days, and what a nested composite adds to that.

## Rules

- Do not change the signatures of existing functions and classes.
- Do not edit the tests to make them pass.
- Keep money in integer cents.

## How you are graded

Hidden tests call the modules and the policy directly, stage by stage. They
check amounts to the cent, the order of violations, error types, and that a
kind registered later works inside a composite. The tests in `tests/` are a
subset of them.
