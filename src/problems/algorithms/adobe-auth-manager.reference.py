# A hash map from token to its expiry time answers renew in O(1). Counting is
# the part to get right: walking the map on every count is O(n) per call. A
# min heap of (expiry, token) lets each call drop exactly the tokens that have
# died since the last call, so the map only ever holds live tokens and the
# count is its size. A renew pushes a fresh heap entry and leaves the old one
# behind; when the old one surfaces, its time no longer matches the map, so it
# is skipped. That also covers level 2, where tokens have their own lifetime
# and expire out of the order they were made in.


class AuthenticationManager:

    def __init__(self, timeToLive: int):
        self.default_ttl = timeToLive
        self.expires_at = {}   # live token -> expiry time
        self.lifetime = {}     # live token -> its own time to live
        self.deadlines = []    # min heap of (expiry, token), may hold stale entries

    def _expire(self, now: int) -> None:
        # A token is gone at its expiry time, before anything else happens then.
        while self.deadlines and self.deadlines[0][0] <= now:
            when, token = heappop(self.deadlines)
            if self.expires_at.get(token) == when:
                del self.expires_at[token]
                del self.lifetime[token]

    # ---- level 1 ----------------------------------------------------------
    def generate(self, tokenId: str, currentTime: int) -> None:
        self.generateWithTtl(tokenId, currentTime, self.default_ttl)

    def renew(self, tokenId: str, currentTime: int) -> None:
        self._expire(currentTime)
        if tokenId not in self.expires_at:
            return
        when = currentTime + self.lifetime[tokenId]
        self.expires_at[tokenId] = when
        heappush(self.deadlines, (when, tokenId))

    def countUnexpiredTokens(self, currentTime: int) -> int:
        self._expire(currentTime)
        return len(self.expires_at)

    # ---- level 2 ----------------------------------------------------------
    def generateWithTtl(self, tokenId: str, currentTime: int, ttl: int) -> None:
        self._expire(currentTime)
        when = currentTime + ttl
        self.expires_at[tokenId] = when
        self.lifetime[tokenId] = ttl
        heappush(self.deadlines, (when, tokenId))
