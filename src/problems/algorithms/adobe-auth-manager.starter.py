class AuthenticationManager:

    def __init__(self, timeToLive: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def generate(self, tokenId: str, currentTime: int) -> None:
        pass

    def renew(self, tokenId: str, currentTime: int) -> None:
        pass

    def countUnexpiredTokens(self, currentTime: int) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def generateWithTtl(self, tokenId: str, currentTime: int, ttl: int) -> None:
        pass


# Your AuthenticationManager object will be instantiated and called as such:
# obj = AuthenticationManager(timeToLive)
# obj.generate(tokenId, currentTime)
# obj.renew(tokenId, currentTime)
# param_3 = obj.countUnexpiredTokens(currentTime)
# obj.generateWithTtl(tokenId, currentTime, ttl)
