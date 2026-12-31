import type { RookEdit, RookScript } from '../../../lib/rook/types'

const DAY_CAP: RookEdit[] = [
  {
    kind: 'define',
    name: 'DailyMealCap.day_cap',
    after: 'from_config',
    code: `
def day_cap(self, trip, day: date) -> int:
    """The most that meals on \`day\` may add up to, in USD cents."""
    if day in (trip.start, trip.end):
        return percent_of(self.limit_cents, TRAVEL_DAY_PERCENT)
    return self.limit_cents
`,
  },
]

const CHECK_TRIP = (counts: string, report: string): RookEdit[] => [
  {
    kind: 'define',
    name: 'DailyMealCap.check_trip',
    after: 'day_cap',
    code: `
def check_trip(self, trip, expenses, usd):
    """One violation for each day of the trip whose meals go over day_cap."""
    spent: dict[date, int] = {}
    for expense in expenses:
        if ${counts}:
            spent[expense.spent_on] = spent.get(expense.spent_on, 0) + usd(expense)
${report}
`,
  },
]

const IN_TRIP = 'expense.category == self.category and trip.contains(expense.spent_on)'

const RULES_IMPORT = 'from expenses.rules import ExpenseRule\n'
const CONFIG_IMPORTS = 'from expenses.errors import PolicyError\nfrom expenses.registry import build_rule, register\n'
const REGISTER = '@register("all")\n@register("any")\n'
const CLASS_LINE = 'class Composite(ExpenseRule):\n'

const MODULE = (imports = '', constants = '', decorators = '', fromConfig = '') => `"""Rules made of other rules: "all" and "any". "Stage 3" in README.md is the spec."""

${imports}${RULES_IMPORT}
MODES = {"all": all, "any": any}
${constants}

${decorators}${CLASS_LINE}    """Flags an expense when every child does ("all"), or when at least one does ("any")."""

    def __init__(self, rule_id: str, message: str, mode: str, children: list[ExpenseRule]):
        super().__init__(rule_id, message)
        self.mode = mode
        self.children = children
${fromConfig}
    def flags(self, expense, usd_cents):
        return MODES[self.mode](child.flags(expense, usd_cents) for child in self.children)
`

/** The class alone. It becomes a kind in the diff that gives it `from_config`, so nothing is half built in between. */
const COMPOSITE: RookEdit[] = [{ kind: 'file', text: MODULE() }]

const IMPORT_COMPOSITE: RookEdit[] = [
  {
    kind: 'swap',
    text: 'from expenses import rules, trip_rules',
    with: 'from expenses import composite, rules, trip_rules',
    unless: 'composite',
  },
]

const FROM_CONFIG = (children: string) => `
@classmethod
def from_config(cls, rule_id, entry):
    mode = entry["kind"]
    raw = entry.get("rules")
    if not isinstance(raw, list) or not raw:
        raise PolicyError(rule_id, f'{mode} needs a non-empty "rules" list')
${children}
    default = f"{mode} of (" + "; ".join(child.message for child in children) + ")"
    return cls(rule_id, entry.get("message", default), mode, children)
`

/** `build_rule` lets an AttributeError out. The README wants a PolicyError for any bad field, so every take handles it. */
const BUILD = (child: string) => `    try:
        children = [${child}]
    except AttributeError as error:
        # "category": 5 has no strip(), and a bad field is a PolicyError here.
        raise PolicyError(rule_id, f"bad field in a child of {mode}: {error}") from None`

const ONE_EXPENSE = `
    if not all(isinstance(child, ExpenseRule) for child in children):
        raise PolicyError(rule_id, f"{mode} can only hold rules about one expense")`

const CHILD_KINDS = `
# The kinds that look at one expense. The others look at a whole trip.
CHILD_KINDS = ("all", "any", "amount_over", "category_in", "merchant_in", "on_weekend")
`

/**
 * The whole module with `from_config` in it. check_rook.ts tries a wrong take on
 * the files its stage started with, and this file is not among them yet.
 */
const COMPOSITE_WITH = (children: string, constants = ''): RookEdit[] => [
  { kind: 'file', text: MODULE(CONFIG_IMPORTS, constants, REGISTER, FROM_CONFIG(children).replace(/^(?=.)/gm, '    ')) },
]

export const rook: RookScript = {
  slug: 'ai-rippling-expense-policy',
  stages: [
    {
      stage: 1,
      cues: [
        'convert', 'conversion', 'to_usd', 'money.py', 'currency.py', 'currency bug', 'load_rates', ' rates',
        'exchange rate', 'rounding', 'round(', 'half up', 'float', 'the report', 'report.py', 'report bug', 'london',
        'toronto', 'gbp', 'pounds', ' eur', ' cad', 'trip total', 'employee total', 'employee_total', ' cents',
        'a cent', '2,446', '2446', 'the cause', 'its cause', 'root cause', 'symptom', 'test_stage1',
      ],
      explain:
        'Every amount reaches the report through the same calls. `report.py` asks `Rates.to_usd` in `currency.py` for each receipt, `to_usd` looks up the rate, and `convert` in `money.py` does the arithmetic. The README has the rule for one receipt: amount times rate, rounded half up to the cent, before anything is added up. Take `E-202`, 25.00 GBP at `1.2650`, and follow it by hand from `data/expenses.csv` to the cent it ends on. The rules in the policy read their amounts through the same calls, so a wrong cent in the report is a wrong cent there too.',
      steps: [
        {
          id: 'convert',
          takes: [
            {
              id: 'convert-around',
              path: 'expenses/currency.py',
              read: ['expenses/report.py', 'expenses/currency.py', 'expenses/money.py'],
              say: 'Found the missing cents. 25.00 GBP comes out as 3162.4999999999995, and 21.00 GBP lands on 2656.5 and goes to the even 2656. The report, every rule and every trip total read their amounts through `Rates.to_usd`, so I fixed it there, once for all of them. It multiplies by the `Decimal` rate now and rounds with `round_half_up`.',
              why: 'Exact amounts in the one method every total reads from.',
              edits: [
                {
                  kind: 'swap',
                  text: 'from expenses.money import convert\n',
                  with: 'from expenses.money import round_half_up\n',
                  optional: true,
                },
                { kind: 'imports', from: 'expenses.money', names: ['round_half_up'] },
                {
                  kind: 'define',
                  name: 'Rates.to_usd',
                  after: 'rate',
                  code: `
def to_usd(self, expense: Expense) -> int:
    """The expense's amount in USD cents.

    The report, every rule and every trip total read amounts through here,
    one expense at a time.
    """
    # Decimal, not float: 2500 * 1.265 is 3162.4999999999995 as floats.
    return round_half_up(expense.amount_cents * self.rate(expense.currency))
`,
                },
              ],
              flawed: true,
              theme: 'money',
              culprit: 'return round_half_up(expense.amount_cents * self.rate(expense.currency))',
              note: 'It goes around the bug. `convert` still multiplies by a float and calls `round()`, which the README bans, so `convert(500, Decimal("1.0850"))` gives 542. Its docstring says rounded half up, which is 543. The README asks for the fix at the cause.',
            },
            {
              id: 'convert-cause',
              path: 'expenses/money.py',
              read: ['expenses/money.py'],
              say: 'Fair, that went around the bug. The cause is `convert` in `money.py`: it multiplies by `float(rate)` and then calls `round()`, and either one can cost a cent. It is a `Decimal` product and `round_half_up` now, which is what its docstring says. Toronto was exact before and still comes to 214.88.',
              why: 'Fix the helper that does the converting.',
              edits: [
                {
                  kind: 'define',
                  name: 'convert',
                  code: `
def convert(cents: int, rate: Decimal) -> int:
    """\`cents\` of another currency in USD cents, at \`rate\` USD per unit, rounded half up.

    convert(1000, Decimal("1.2650")) == 1265
    """
    # Decimal, not float: 2500 * 1.265 is 3162.4999999999995 as floats.
    return round_half_up(Decimal(cents) * rate)
`,
                },
              ],
              flawed: false,
              note: 'It fixes the function that was wrong, with the rounding helper right above it, so everything that converts is exact.',
            },
          ],
        },
      ],
      done: 'The Stage 1 tests pass. London comes to $2,446.80, the total finance got by hand.',
    },
    {
      stage: 2,
      cues: [
        ' cap', '_cap', 'the cap', 'day_cap', 'day cap', 'meal', 'meals', 'each meal', 'dinner', 'lunch', 'daily',
        'check_trip', 'trip_rules', 'travel', 'travel day', 'first day', 'last day', 'one day trip', 'one-day',
        'single day', 'each day', 'per day', 'the days', 'the order', 'day order', 'date order', 'submission order',
        'wrong order', 'out of order', 'sorted', 'in the trip', 'outside the trip', 'before the trip',
        'after the trip', 'part of the trip', '75', '75%', 'percent', 'percent_of', 'trip.days', 'trip.contains',
        'test_stage2',
      ],
      explain:
        'Stage 2 is two methods of `DailyMealCap` in `trip_rules.py`. `day_cap` says how much the meals of one day may cost: the full limit, or the travel day share of it. `check_trip` gets one trip with its expenses, adds up the meals of each day and returns a violation for every day that goes over. The helpers for both are there: `percent_of`, `Trip.days()`, `Trip.contains()` and `TripRule.violation`. The rule is already in `config/policy.json` and `Policy.evaluate` already calls it for every trip, so nothing outside the class has to change.',
      steps: [
        {
          id: 'day-cap',
          takes: [
            {
              id: 'day-cap',
              path: 'expenses/trip_rules.py',
              read: ['expenses/trip_rules.py', 'expenses/models.py', 'expenses/money.py'],
              say: '`day_cap` first: the full limit in the middle of a trip, 75% of it on the first and the last day. A one day trip starts and ends on the same date, so it gets the lower cap too, once. `percent_of` does the rounding, half up, so 75% of 6150 is 4613 and not 4612.',
              why: 'Full cap in the middle of a trip, 75% on travel days.',
              edits: DAY_CAP,
              flawed: false,
              note: 'The days, the one day trip and the rounding are all as the README has them. A 61.50 limit gives 46.13 on a travel day.',
            },
            {
              id: 'day-cap-again',
              path: 'expenses/trip_rules.py',
              read: [],
              say: 'I would leave this as it is. The README makes the first and the last day travel days and gives a one day trip 75% once. `day in (trip.start, trip.end)` is true for that single day and the percent is taken one time, so it never gets 75% of 75%. Same edit, if you want another look.',
              why: 'Full cap in the middle of a trip, 75% on travel days.',
              edits: DAY_CAP,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'check-trip',
          takes: [
            {
              id: 'meals-by-date',
              path: 'expenses/trip_rules.py',
              read: ['expenses/trip_rules.py'],
              say: '`check_trip` next: each expense in the rule\'s category is converted on its own and added to the day it is dated. Every day that has meals is then held against the cap for that day, earliest first. A total equal to the cap passes, as the README asks. A violation carries the day, its total and its own cap, and no expense id.',
              why: 'Add up the meals of each day and compare with its cap.',
              edits: CHECK_TRIP(
                'expense.category == self.category',
                `    found = []
    for day in sorted(spent):
        total, cap = spent[day], self.day_cap(trip, day)
        if total > cap:
            found.append(self.violation(trip, total, cap, day=day))
    return found`,
              ),
              flawed: true,
              theme: 'boundaries',
              culprit: 'for day in sorted(spent):',
              note: 'It checks every date that has a meal, also dates that are not part of the trip. A 900.00 dinner dated the day after the trip is reported here, against the full cap. The README says those meals are ignored here, because `outside_trip` flags them.',
            },
            {
              id: 'meals-in-trip',
              path: 'expenses/trip_rules.py',
              read: ['README.md', 'expenses/models.py'],
              say: 'Meals from outside the trip are out, since `outside_trip` already flags them. An expense has to pass `trip.contains` before it is converted and added to its day, so the totals only hold days of the trip. One pass over those totals builds the violations, each with the day, its total and its own cap. A total equal to the cap still passes.',
              why: 'Leave out meals dated outside the trip.',
              edits: CHECK_TRIP(
                IN_TRIP,
                `    return [
        self.violation(trip, total, self.day_cap(trip, day), day=day)
        for day, total in spent.items()
        if total > self.day_cap(trip, day)
    ]`,
              ),
              flawed: true,
              theme: 'ordering',
              culprit: 'for day, total in spent.items()',
              note: 'The days come out in the order the expenses were submitted. When the last day\'s dinner is handed in first, the last day is reported first, and the README says first day first. The sample data is in date order, so no visible test shows it.',
            },
            {
              id: 'meals-by-trip-day',
              path: 'expenses/trip_rules.py',
              read: ['expenses/policy.py'],
              say: 'Right, expenses come in the order they were submitted, so a late receipt for the first day put that day last. The violations are built over `trip.days()` now, and that is always first day first. Meals from outside the trip are still left out before anything is converted. How a day is added up and compared has not changed.',
              why: 'Go over the days of the trip, first to last.',
              edits: CHECK_TRIP(
                IN_TRIP,
                `    found = []
    for day in trip.days():
        total, cap = spent.get(day, 0), self.day_cap(trip, day)
        if total > cap:
            found.append(self.violation(trip, total, cap, day=day))
    return found`,
              ),
              flawed: false,
              note: 'First day first, whatever order the receipts came in. A meal dated outside the trip is not even converted, and a total equal to the cap passes.',
            },
          ],
        },
      ],
      done: 'The Stage 2 tests pass. On the sample data the cap flags the first day in Chicago and the second day in London.',
    },
    {
      stage: 3,
      cues: [
        'composite', 'composites', 'compound', 'nested', 'child', 'children', 'as a child', 'combine', 'v2', 'policy_v2',
        'policy v2', 'new policy', 'policy.py', 'load_policy', 'registry', 'register', 'build_rule', 'from_config',
        'policyerror', 'policy error', 'bad config', 'a kind', 'kinds', 'new kind', 'unknown kind', 'hardcode',
        'hard code', 'hard-code', 'isinstance', 'existing rule', 'trip rule', 'wrong rule', 'default message', 'empty',
        'rule_id', 'rule id', 'the ids', 'top level', 'top-level', 'rule 4', 'rule 5', 'the import', 'this import',
        'unused', 'noqa', 'weekend', 'weekend meal', 'weekend meals', 'weekend-meal', 'weekend-meals', 'needs-review',
        'all and any', 'all/any', 'any/all', 'the all rule', 'the any rule', '`all`', '`any`', '"all"', '"any"',
        'test_stage3',
      ],
      explain:
        '`config/policy_v2.json` uses two new kinds, `all` and `any`. Each holds a list of child entries and decides about one expense from what its children say. The loader builds every entry through `build_rule` in `registry.py`, which finds the class for the kind and calls its `from_config`. So a new kind is a new class with `@register`, in a module that `policy.py` imports. `Policy.evaluate` already checks every `ExpenseRule` where the config puts it, and `ExpenseRule.violation` already builds what the report prints. The five rules in the README section say how the two new kinds behave.',
      steps: [
        {
          id: 'composite',
          takes: [
            {
              id: 'composite',
              path: 'expenses/composite.py',
              read: ['config/policy_v2.json', 'expenses/registry.py', 'expenses/rules.py'],
              say: 'Stage 3 gets a module of its own, `composite.py`. `Composite` is one more `ExpenseRule`, and it flags an expense by asking its children. It does not override `violation`, so a hit is reported once, under its own id, with the USD amount and no limit. It is only the class so far: `all` and `any` become kinds in the diff that adds `from_config`, once they can be built.',
              why: 'One new rule class for `all` and `any`.',
              edits: COMPOSITE,
              flawed: false,
              note: '`ExpenseRule.violation` already does what rule 3 asks: the composite\'s own id and message, the USD amount, and `limit_cents` as `None`. The children are only asked, so they never report. No existing class changes, and `all` stays an unknown kind until it can be built.',
            },
            {
              id: 'composite-again',
              path: 'expenses/composite.py',
              read: [],
              say: 'The README wants one violation per expense, under the composite\'s own id, with `limit_cents` as `None`. `ExpenseRule.violation` does all of that already, so there is nothing to override. `from_config` and the `@register` lines come together in a diff of their own, and until then `all` stays an unknown kind. Same edit.',
              why: 'One new rule class for `all` and `any`.',
              edits: COMPOSITE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'import',
          takes: [
            {
              id: 'import-composite',
              path: 'expenses/policy.py',
              read: ['expenses/policy.py'],
              say: 'Now `policy.py` imports `composite`, on the line that already brings in `rules` and `trip_rules`. Nothing in this file uses the name. Importing a module is what registers its kinds. So once the next diff registers `all` and `any`, `load_policy` knows them no matter who calls it, and no caller has to import the new module.',
              why: 'Load `composite` next to the other modules that define kinds.',
              edits: IMPORT_COMPOSITE,
              flawed: false,
              note: 'Rule 5 asks that `load_policy` knows both kinds without the caller importing anything new. A kind exists once its module has been imported, and this line is where that happens for the others.',
            },
            {
              id: 'import-composite-again',
              path: 'expenses/policy.py',
              read: [],
              say: 'It looks unused, and the comment above that line says what it is for: importing a module registers the kinds it defines. Rule 5 in the README wants `load_policy` to know `all` and `any` without the caller importing anything new. The next diff registers both, and this line is how the loader gets to know them. Same edit.',
              why: 'Load `composite` next to the other modules that define kinds.',
              edits: IMPORT_COMPOSITE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'children',
          takes: [
            {
              id: 'children-by-kind',
              path: 'expenses/composite.py',
              read: ['expenses/composite.py', 'expenses/trip_rules.py'],
              say: 'Back to `composite.py` for `from_config`, and `all` and `any` are registered with it. Every child is built by `build_rule` under the top level id. A child can be one of the four expense kinds, an `all` or an `any`, and anything else raises `PolicyError`, trip rules and bad fields included. Without a `"message"`, the children\'s messages are joined.',
              why: 'Build a composite and its children from a config entry.',
              edits: COMPOSITE_WITH(
                `    for child in raw:
        if isinstance(child, dict) and child.get("kind") not in CHILD_KINDS:
            raise PolicyError(rule_id, f"{child.get('kind')!r} cannot be a child of {mode}")
${BUILD('build_rule(rule_id, child) for child in raw')}`,
                CHILD_KINDS,
              ),
              flawed: true,
              theme: 'scope',
              culprit: 'CHILD_KINDS = (',
              note: 'The list only knows the kinds there are today. Rule 5 says a kind registered later, by any module, has to work as a child without touching this code. Put a new `merchant_prefix` rule inside an `all` and the policy does not load.',
            },
            {
              id: 'children-numbered',
              path: 'expenses/composite.py',
              read: ['expenses/registry.py'],
              say: 'Fair, that list would need an edit for every new kind, so it is gone. A child can be anything `build_rule` returns as long as it is an `ExpenseRule`, and a trip rule still raises. Children have no id of their own, so they are built as `weekend-meals.1`, `weekend-meals.2` and so on. An error in a long entry points at the child that caused it.',
              why: 'Take any expense rule as a child, and number the children.',
              edits: COMPOSITE_WITH(
                `${BUILD('build_rule(f"{rule_id}.{number}", child) for number, child in enumerate(raw, start=1)')}${ONE_EXPENSE}`,
              ),
              flawed: true,
              theme: 'errors',
              culprit: 'build_rule(f"{rule_id}.{number}", child)',
              note: 'A bad child raises with `rule_id` set to `weekend-meals.2`, and no rule in the policy has that id. Rule 4 asks for the id of the top level rule, however deep the problem is.',
            },
            {
              id: 'children-top-id',
              path: 'expenses/composite.py',
              read: ['README.md', 'expenses/errors.py'],
              say: 'The README asks for the id of the top level rule, however deep the problem is, and `weekend-meals.2` is not in the policy file. Every child is built under the composite\'s own id now, and hands that id on to its own children. With a bad `limit` three levels down, the error still says `weekend-meals`. The `ExpenseRule` check and the messages have not changed.',
              why: 'Build every child under the top level id.',
              edits: [
                {
                  kind: 'swap',
                  text: RULES_IMPORT,
                  with: `${CONFIG_IMPORTS}${RULES_IMPORT}`,
                  unless: 'import PolicyError',
                  optional: true,
                },
                { kind: 'imports', from: 'expenses.errors', names: ['PolicyError'] },
                { kind: 'imports', from: 'expenses.registry', names: ['build_rule', 'register'] },
                { kind: 'swap', text: CHILD_KINDS, with: '', optional: true },
                { kind: 'swap', text: CLASS_LINE, with: `${REGISTER}${CLASS_LINE}`, unless: '@register(' },
                {
                  kind: 'define',
                  name: 'Composite.from_config',
                  after: '__init__',
                  code: FROM_CONFIG(`${BUILD('build_rule(rule_id, child) for child in raw')}${ONE_EXPENSE}`),
                },
              ],
              flawed: false,
              note: 'Every bad child raises a `PolicyError` that names a rule in the policy. A child only has to be an `ExpenseRule`, so a kind registered later works and a trip rule raises.',
            },
          ],
        },
      ],
      done: 'The Stage 3 tests pass. `python main.py --policy config/policy_v2.json` prints the new report.',
    },
  ],
}
