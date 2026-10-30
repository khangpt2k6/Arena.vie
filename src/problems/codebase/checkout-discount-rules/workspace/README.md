# Checkout Pricing

You are given a service that prices a shopping cart. Discounts are
**rules**, configured in `config/rules.json`. Each rule type is its own class.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
python main.py        # price a sample cart with config/rules.json
pytest                # run the tests in tests/
```

## Project layout

```
main.py                            prints a receipt for a sample cart
config/rules.json                  the rules main.py uses
shop/cart.py                       Cart, LineItem
shop/pricing/engine.py             price(cart, rules) -> Receipt
shop/pricing/registry.py           RULE_TYPES, build_rules(config)
shop/pricing/rules/base.py         Rule, the base class of every rule
shop/pricing/rules/percent_off.py  PercentOff
shop/pricing/rules/bulk.py         BulkDiscount
tests/                             tests you can run with pytest
```

A config entry is a dict with a `"type"` key. `build_rules` looks the type up
in `RULE_TYPES` and passes every other key to the class as a keyword argument.

```json
{"type": "bulk", "sku": "soap", "min_qty": 3, "cents_off_each": 50, "priority": 20}
```

All amounts are integer cents.

## Your task

### 1. Bug: stacked discounts are priced wrong

`price(cart, rules)` has three problems. Fix all of them in
`shop/pricing/engine.py`.

- Rules must be applied in ascending `priority`. Rules with the same priority
  keep the order they have in the list.
- Each rule must receive the **running total**: the subtotal minus every
  discount applied before it. Currently every rule receives the original subtotal.
- A discount can never take the running total below 0. If a rule returns more
  than the running total, use the running total instead.

Everything else about the receipt stays the same:

- `discounts` lists `(rule.name, cents)` in the order the rules were applied.
- A rule whose discount is 0 is left out of `discounts`.
- `total_cents` is the subtotal minus every discount.

Example: a cart of 4 soap at 400 and 1 towel at 1200 (subtotal 2800) with a
10% rule at priority 50 and a 50 cents per soap bulk rule at priority 20.
Bulk goes first and takes 200, leaving 2600. Then 10% of 2600 is 260. The
total is 2340.

### 2. Feature: a buy X get Y rule

Create `shop/pricing/rules/buy_x_get_y.py` with a class `BuyXGetY`, a
subclass of `Rule`.

```python
BuyXGetY(sku, buy, free, priority=100)
```

- Its `name` is `"buy_x_get_y"`.
- For every `buy + free` units of `sku` in the cart, `free` of them cost
  nothing. The discount is the number of free units times the unit price of
  `sku`.
- Example: `buy=2, free=1` with 7 units at 300 cents. That is 2 full groups of
  3, so 2 units are free and the discount is 600.
- A cart without `sku` gets a discount of 0.

Register it in `RULE_TYPES` under `"buy_x_get_y"`, so it can be used from
config.

### 3. Bug: unknown rule types

A config entry with a type that is not in `RULE_TYPES` currently raises
`KeyError`. `build_rules` must raise `ValueError("unknown rule type: <type>")`
instead, for example `ValueError("unknown rule type: coupon")`.

## Rules

- Do not change the signatures of existing functions and classes.
- Do not change `PercentOff` or `BulkDiscount`.

## How you are graded

Hidden tests build carts and rules and call `price` and `build_rules`
directly. They also import `BuyXGetY` from the path above. The tests in
`tests/` are a subset of them.
