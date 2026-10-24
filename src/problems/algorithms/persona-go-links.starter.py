class GoLinks:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def create(self, alias: str, url: str) -> bool:
        pass

    def visit(self, alias: str) -> str:
        pass

    def remove(self, alias: str) -> bool:
        pass

    # ---- level 2 ----------------------------------------------------------
    def signIn(self, user: str) -> str:
        pass

    def signOut(self, session: str) -> bool:
        pass

    def createAs(self, session: str, alias: str, url: str) -> bool:
        pass

    def removeAs(self, session: str, alias: str) -> bool:
        pass

    def ownerOf(self, alias: str) -> str:
        pass

    # ---- level 3 ----------------------------------------------------------
    def topLinks(self, k: int) -> List[str]:
        pass

    def linksBy(self, user: str) -> List[str]:
        pass


# Your GoLinks object will be instantiated and called as such:
# obj = GoLinks()
# param_1 = obj.create(alias, url)
# param_2 = obj.visit(alias)
# param_3 = obj.remove(alias)
# param_4 = obj.signIn(user)
# param_5 = obj.signOut(session)
# param_6 = obj.createAs(session, alias, url)
# param_7 = obj.removeAs(session, alias)
# param_8 = obj.ownerOf(alias)
# param_9 = obj.topLinks(k)
# param_10 = obj.linksBy(user)
