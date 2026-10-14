class MusicPlayer:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addSong(self, name: str) -> int:
        pass

    def playSong(self, songId: int, userId: int) -> str:
        pass

    def getAnalytics(self) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def recentSongs(self, userId: int, k: int) -> List[str]:
        pass

    # ---- level 3 ----------------------------------------------------------
    def starSong(self, userId: int, songId: int) -> bool:
        pass

    def unstarSong(self, userId: int, songId: int) -> bool:
        pass

    def lastStarred(self, userId: int, n: int) -> List[str]:
        pass
