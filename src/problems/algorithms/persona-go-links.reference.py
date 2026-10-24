# One dict from alias to link record serves every level. Aliases are
# lowercased once, at the door, so "Docs" and "docs" land on the same key.
# Sessions are a second dict from token to user. The analytics read the same
# records the redirects write, so nothing has to be kept in sync by hand.
from typing import Dict, List, Optional

SCHEMES = ("http://", "https://")


class _Link:
    __slots__ = ("url", "owner", "visits")

    def __init__(self, url: str, owner: str) -> None:
        self.url = url
        self.owner = owner  # "" for a link made through the admin path
        self.visits = 0


class GoLinks:

    def __init__(self):
        self._links: Dict[str, _Link] = {}
        self._sessions: Dict[str, str] = {}  # token -> user
        self._issued = 0

    def _add(self, alias: str, url: str, owner: str) -> bool:
        key = alias.lower()
        if key in self._links or not url.startswith(SCHEMES):
            return False
        self._links[key] = _Link(url, owner)
        return True

    def _user(self, session: str) -> Optional[str]:
        return self._sessions.get(session)

    # ---- level 1 ----------------------------------------------------------
    def create(self, alias: str, url: str) -> bool:
        return self._add(alias, url, "")

    def visit(self, alias: str) -> str:
        link = self._links.get(alias.lower())
        if link is None:
            return ""
        link.visits += 1
        return link.url

    def remove(self, alias: str) -> bool:
        return self._links.pop(alias.lower(), None) is not None

    # ---- level 2 ----------------------------------------------------------
    def signIn(self, user: str) -> str:
        self._issued += 1
        token = "s" + str(self._issued)
        self._sessions[token] = user
        return token

    def signOut(self, session: str) -> bool:
        return self._sessions.pop(session, None) is not None

    def createAs(self, session: str, alias: str, url: str) -> bool:
        user = self._user(session)
        if user is None:
            return False
        return self._add(alias, url, user)

    def removeAs(self, session: str, alias: str) -> bool:
        user = self._user(session)
        key = alias.lower()
        link = self._links.get(key)
        if user is None or link is None or link.owner != user:
            return False
        del self._links[key]
        return True

    def ownerOf(self, alias: str) -> str:
        link = self._links.get(alias.lower())
        return "" if link is None else link.owner

    # ---- level 3 ----------------------------------------------------------
    def topLinks(self, k: int) -> List[str]:
        ranked = sorted(self._links.items(), key=lambda item: (-item[1].visits, item[0]))
        return [alias for alias, _ in ranked[:k]]

    def linksBy(self, user: str) -> List[str]:
        return sorted(alias for alias, link in self._links.items() if link.owner == user)
