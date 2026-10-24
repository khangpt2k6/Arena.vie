# Keep a count per ingredient and the running discount total, and change the
# total by the difference in tier each time one count moves. Then the total is
# O(1) to read. History is a list of changes, (kind, name, ingredients), and a
# cursor: undo applies the inverse of the change before the cursor, redo
# reapplies the one after it. No snapshot of the cart is ever stored.
from bisect import bisect_right
from typing import Dict, List, Tuple


class RecipeCart:

    def __init__(self, tiers: List[List[int]]):
        self._mins = [tier[0] for tier in tiers]
        self._amounts = [tier[1] for tier in tiers]
        self._recipes: Dict[str, List[str]] = {}
        self._counts: Dict[str, int] = {}
        self._total = 0
        self._history: List[Tuple[str, str, List[str]]] = []
        self._cursor = 0  # how many changes in _history are applied

    def _discount(self, count: int) -> int:
        tier = bisect_right(self._mins, count) - 1
        return self._amounts[tier] if tier >= 0 else 0

    def _bump(self, ingredient: str, delta: int) -> None:
        old = self._counts.get(ingredient, 0)
        new = old + delta
        self._total += self._discount(new) - self._discount(old)
        if new:
            self._counts[ingredient] = new
        else:
            del self._counts[ingredient]

    def _put(self, name: str, ingredients: List[str]) -> None:
        self._recipes[name] = ingredients
        for ingredient in ingredients:
            self._bump(ingredient, 1)

    def _take(self, name: str) -> List[str]:
        ingredients = self._recipes.pop(name)
        for ingredient in ingredients:
            self._bump(ingredient, -1)
        return ingredients

    def _record(self, kind: str, name: str, ingredients: List[str]) -> None:
        # A new change makes everything that could still be redone unreachable.
        del self._history[self._cursor:]
        self._history.append((kind, name, ingredients))
        self._cursor += 1

    # ---- level 1 ----------------------------------------------------------
    def addRecipe(self, name: str, ingredients: List[str]) -> bool:
        if name in self._recipes:
            return False
        ingredients = list(ingredients)
        self._put(name, ingredients)
        self._record("add", name, ingredients)
        return True

    def removeRecipe(self, name: str) -> bool:
        if name not in self._recipes:
            return False
        ingredients = self._take(name)
        self._record("remove", name, ingredients)
        return True

    def count(self, ingredient: str) -> int:
        return self._counts.get(ingredient, 0)

    def totalDiscount(self) -> int:
        return self._total

    # ---- level 2 ----------------------------------------------------------
    def undo(self) -> bool:
        if self._cursor == 0:
            return False
        kind, name, ingredients = self._history[self._cursor - 1]
        if kind == "add":
            self._take(name)
        else:
            self._put(name, ingredients)
        self._cursor -= 1
        return True

    def redo(self) -> bool:
        if self._cursor == len(self._history):
            return False
        kind, name, ingredients = self._history[self._cursor]
        if kind == "add":
            self._put(name, ingredients)
        else:
            self._take(name)
        self._cursor += 1
        return True

    # ---- level 3 ----------------------------------------------------------
    def version(self) -> int:
        return self._cursor

    def checkout(self, version: int) -> bool:
        if version < 0 or version > self._cursor:
            return False
        while self._cursor > version:
            self.undo()
        del self._history[version:]
        return True
