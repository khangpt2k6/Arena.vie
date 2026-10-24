class RecipeCart:

    def __init__(self, tiers: List[List[int]]):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addRecipe(self, name: str, ingredients: List[str]) -> bool:
        pass

    def removeRecipe(self, name: str) -> bool:
        pass

    def count(self, ingredient: str) -> int:
        pass

    def totalDiscount(self) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def undo(self) -> bool:
        pass

    def redo(self) -> bool:
        pass

    # ---- level 3 ----------------------------------------------------------
    def version(self) -> int:
        pass

    def checkout(self, version: int) -> bool:
        pass


# Your RecipeCart object will be instantiated and called as such:
# obj = RecipeCart(tiers)
# param_1 = obj.addRecipe(name, ingredients)
# param_2 = obj.removeRecipe(name)
# param_3 = obj.count(ingredient)
# param_4 = obj.totalDiscount()
# param_5 = obj.undo()
# param_6 = obj.redo()
# param_7 = obj.version()
# param_8 = obj.checkout(version)
