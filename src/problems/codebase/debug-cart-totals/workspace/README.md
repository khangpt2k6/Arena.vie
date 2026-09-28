# Shop Cart

The cart behind a small online shop. It works for most orders, but two bug
reports came in this week. Find the cause of each one and fix it without
breaking anything that works today.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
python main.py     # print a receipt for a sample order
pytest             # run the tests in tests/
```

## Project layout

```
shop/cart.py       Cart
shop/receipt.py    render_receipt, dollars
main.py            builds a sample order and prints its receipt
tests/test_cart.py tests you can run with pytest
```

## How the cart should behave

The cart holds one line per sku. A line has a quantity and a unit price in
cents. Lines are kept in the order their sku was first added. A sku whose line
was deleted and is added again goes to the end.

`add(sku, quantity, unit_price) -> int`

- If `quantity <= 0`, raise `ValueError("quantity must be positive")`.
- If `unit_price < 0`, raise `ValueError("price must not be negative")`.
- The quantity is checked before the price. When an error is raised, the cart
  is unchanged.
- If there is no line for `sku`, create one at the end of the cart.
- If the line exists, add `quantity` to it and set its unit price to
  `unit_price`. The line keeps its position.
- Return the quantity now on the line.

`remove(sku, quantity) -> int`

- If `quantity <= 0`, raise `ValueError("quantity must be positive")`.
- If there is no line for `sku`, return 0.
- If `quantity` is greater than or equal to the quantity on the line, delete
  the line and return 0.
- Otherwise subtract `quantity` from the line and return what is left.

The rest:

- `quantity(sku)` returns the quantity on the line, or 0 if there is no line.
- `count()` returns the total quantity over every line.
- `subtotal()` returns the sum of quantity times unit price, in cents.
- `lines()` returns one string per line in cart order, formatted as
  `"<sku> x<quantity> @<unit_price>"`, for example `"apple x3 @150"`.
- `clear()` deletes every line and returns how many lines it deleted.

## Bug reports

### 1. Old price after adding more

> A customer added 2 mugs at 8.00, then added 1 more after the price went up to
> 9.00. The cart charged 8.00 for all three mugs.

The newest price applies to the whole line. `test_adding_again_uses_the_new_price`
reproduces this report.

### 2. Empty line on the receipt

> I added a tea and then removed it. The receipt still printed a tea line with a
> quantity of 0.

There is no test for this report yet. Reproduce it first, for example with
`python main.py`.

## Your task

Fix both bugs in the code, not in the tests. Change only what is needed:
everything else in the cart already works and must keep working.

## How you are graded

Hidden tests call `Cart` directly. They check every return value, every string
from `lines()` and the exact message of every `ValueError`. Some of them
already pass on the code you were given and must still pass after your fix.
The tests in `tests/` are a subset of them.
