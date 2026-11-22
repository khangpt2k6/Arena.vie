# Build the playlist one play at a time and track how many different songs
# it has used so far. Each new play is either a song not heard yet or a song
# heard before. The replay gap in level 2 only shrinks the second choice: the
# last k plays are k different songs, and none of them may play again yet.

MOD = 10**9 + 7


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def numPlaylists(self, n: int, goal: int) -> int:
        # ways[j]: playlists of the length built so far that use exactly j
        # different songs. It starts as the empty playlist.
        ways = [1] + [0] * n
        for _ in range(goal):
            longer = [0] * (n + 1)
            for j in range(1, n + 1):
                new_song = ways[j - 1] * (n - j + 1)
                old_song = ways[j] * j
                longer[j] = (new_song + old_song) % MOD
            ways = longer
        return ways[n]

    # ---- level 2 ----------------------------------------------------------
    def numMusicPlaylists(self, n: int, goal: int, k: int) -> int:
        # Same table. Of the j songs heard so far, the last k plays block k
        # of them, so only j - k may play again (none while j <= k).
        ways = [1] + [0] * n
        for _ in range(goal):
            longer = [0] * (n + 1)
            for j in range(1, n + 1):
                new_song = ways[j - 1] * (n - j + 1)
                old_song = ways[j] * max(j - k, 0)
                longer[j] = (new_song + old_song) % MOD
            ways = longer
        return ways[n]
