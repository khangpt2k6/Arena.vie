# Levels become ranks (NONE 0 up to FULL_ACCESS 4), so "the strongest grant"
# is a max. Grants are stored per page, one map for users and one for groups,
# and access walks from the page up through its parents, taking the max of
# what it meets. A page that stops inheriting ends the walk after itself.

LEVELS = ["NONE", "VIEW", "COMMENT", "EDIT", "FULL_ACCESS"]
RANK = {name: rank for rank, name in enumerate(LEVELS)}
TOP = 0


class PagePermissions:

    def __init__(self):
        self._parent = {}       # page -> parent page, TOP for a top level page
        self._user_grants = {}  # page -> {user: rank}
        self._group_grants = {}  # page -> {group: rank}
        self._groups = {}       # user -> set of groups
        self._isolated = set()  # pages that stopped inheriting

    # ---- level 1 ----------------------------------------------------------
    def addPage(self, pageId: int, parentId: int) -> None:
        self._parent[pageId] = parentId

    def grant(self, pageId: int, user: str, level: str) -> None:
        self._user_grants.setdefault(pageId, {})[user] = RANK[level]

    def access(self, pageId: int, user: str) -> str:
        groups = self._groups.get(user, ())
        best = 0
        page = pageId
        while page != TOP:
            grants = self._user_grants.get(page)
            if grants:
                best = max(best, grants.get(user, 0))
            group_grants = self._group_grants.get(page)
            if group_grants and groups:
                for group in groups:
                    best = max(best, group_grants.get(group, 0))
            if page in self._isolated:
                break
            page = self._parent[page]
        return LEVELS[best]

    # ---- level 2 ----------------------------------------------------------
    def addToGroup(self, user: str, group: str) -> None:
        self._groups.setdefault(user, set()).add(group)

    def removeFromGroup(self, user: str, group: str) -> None:
        self._groups.get(user, set()).discard(group)

    def grantGroup(self, pageId: int, group: str, level: str) -> None:
        self._group_grants.setdefault(pageId, {})[group] = RANK[level]

    # ---- level 3 ----------------------------------------------------------
    def stopInheriting(self, pageId: int) -> None:
        self._isolated.add(pageId)

    def movePage(self, pageId: int, newParentId: int) -> bool:
        # Refuse to move a page under itself or under one of its descendants:
        # walking up from the new parent would meet the page.
        page = newParentId
        while page != TOP:
            if page == pageId:
                return False
            page = self._parent[page]
        self._parent[pageId] = newParentId
        return True
