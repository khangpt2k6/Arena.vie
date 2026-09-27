import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const checkoutDiscountRules = defineCodebase({
  slug: 'checkout-discount-rules',
  title: 'Checkout: Discount Rules',
  difficulty: 'Hard',
  budgetMinutes: 50,
  topics: ['Codebase', 'Plugins', 'Bug fix'],
  oopFocus: [
    'Adding a feature by adding a class, the way the codebase already does it',
    'Registering a plugin instead of teaching the engine a new special case',
    'Fixing an ordering bug in code that looks correct for one rule',
  ],
  summary: 'Fix how a pricing engine stacks discounts, add a buy X get Y rule as a new plugin, and reject unknown rule types.',
  hints: [
    'Read percent_off.py and bulk.py before you write buy_x_get_y.py. The new rule has the same shape.',
    'sorted() is stable, so sorting by priority keeps equal priorities in list order for free.',
    'Keep a running total in price and subtract each discount from it as you go.',
    'The new rule is not usable from config until it is in RULE_TYPES.',
  ],
  editorial: `
<p>The codebase is built so that a new discount is a new file. The engine
never names a rule type, and the registry is the only place that maps a
config string to a class. The task follows that design rather than fighting
it.</p>

<h3>The engine bugs</h3>
<p>With one rule the old engine is correct, which is why the bugs survived.
With two, the order matters and so does what each rule is told the total is.
Sorting by priority and passing a running total fixes both, and capping each
discount at the running total keeps the receipt from going negative.</p>

<h3>A plugin, not a special case</h3>
<p><code>BuyXGetY</code> subclasses <code>Rule</code>, lives in its own
module like the other two, and is registered in <code>RULE_TYPES</code>. The
engine does not change for it at all. An <code>if kind == "buy_x_get_y"</code>
inside <code>price</code> would pass the tests and make the next rule type a
change to the engine again.</p>

<h3>Errors at the boundary</h3>
<p>A bad config is a user error, so it gets a <code>ValueError</code> with a
message that names the bad type, raised where config enters the program.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'shop/pricing/engine.py'],
})
