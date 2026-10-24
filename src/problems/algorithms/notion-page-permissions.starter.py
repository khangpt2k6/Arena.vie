class PagePermissions:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addPage(self, pageId: int, parentId: int) -> None:
        pass

    def grant(self, pageId: int, user: str, level: str) -> None:
        pass

    def access(self, pageId: int, user: str) -> str:
        pass

    # ---- level 2 ----------------------------------------------------------
    def addToGroup(self, user: str, group: str) -> None:
        pass

    def removeFromGroup(self, user: str, group: str) -> None:
        pass

    def grantGroup(self, pageId: int, group: str, level: str) -> None:
        pass

    # ---- level 3 ----------------------------------------------------------
    def stopInheriting(self, pageId: int) -> None:
        pass

    def movePage(self, pageId: int, newParentId: int) -> bool:
        pass


# Your PagePermissions object will be instantiated and called as such:
# obj = PagePermissions()
# obj.addPage(pageId, parentId)
# obj.grant(pageId, user, level)
# param_3 = obj.access(pageId, user)
# obj.addToGroup(user, group)
# obj.removeFromGroup(user, group)
# obj.grantGroup(pageId, group, level)
# obj.stopInheriting(pageId)
# param_8 = obj.movePage(pageId, newParentId)
