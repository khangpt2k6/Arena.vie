# Each song owns the set of users who played it, so a play is O(1) and the
# analytics only sort. Each listener owns two ordered dicts, one keyed by song
# in the order the songs were last played and one in the order they were
# starred. Moving a key to the end of an OrderedDict is O(1), which is what
# makes "the last k distinct songs" cheap.
from collections import OrderedDict
from itertools import islice
from typing import List


class Song:
    """A song and the distinct users who have played it."""

    def __init__(self, song_id: int, name: str):
        self.song_id = song_id
        self.name = name
        self._listeners = set()

    def play(self, user_id: int) -> None:
        self._listeners.add(user_id)  # a set counts each user once

    def rank_key(self):
        """Most unique listeners first, then name, then id."""
        return (-len(self._listeners), self.name, self.song_id)

    def report(self) -> str:
        return '%s (%d unique listeners)' % (self.name, len(self._listeners))


def _newest_names(songs: OrderedDict, k: int) -> List[str]:
    """Names of the last k songs added to an ordered dict, newest first."""
    return [song.name for song in islice(reversed(songs.values()), k)]


class Listener:
    """One user's history: what they played last, and what they starred."""

    def __init__(self):
        self._recent = OrderedDict()  # song id -> Song, least recent first
        self._starred = OrderedDict()  # song id -> Song, oldest star first

    def play(self, song: Song) -> None:
        self._recent[song.song_id] = song
        self._recent.move_to_end(song.song_id)  # a replay moves it to the front

    def recent(self, k: int) -> List[str]:
        return _newest_names(self._recent, k)

    def star(self, song: Song) -> bool:
        if song.song_id in self._starred:
            return False
        self._starred[song.song_id] = song
        return True

    def unstar(self, song_id: int) -> bool:
        return self._starred.pop(song_id, None) is not None

    def starred(self, n: int) -> List[str]:
        return _newest_names(self._starred, n)


class MusicPlayer:

    def __init__(self):
        self._songs = {}  # id -> Song
        self._listeners = {}  # user id -> Listener

    # ---- level 1 ----------------------------------------------------------
    def addSong(self, name: str) -> int:
        song_id = len(self._songs) + 1
        self._songs[song_id] = Song(song_id, name)
        return song_id

    def playSong(self, songId: int, userId: int) -> str:
        song = self._songs.get(songId)
        if song is None:
            return 'Error: Song ID %d does not exist.' % songId
        song.play(userId)
        self._listener(userId).play(song)
        return ''

    def getAnalytics(self) -> List[str]:
        ranked = sorted(self._songs.values(), key=Song.rank_key)
        return [song.report() for song in ranked]

    # ---- level 2 ----------------------------------------------------------
    def recentSongs(self, userId: int, k: int) -> List[str]:
        listener = self._listeners.get(userId)
        return listener.recent(k) if listener else []

    # ---- level 3 ----------------------------------------------------------
    def starSong(self, userId: int, songId: int) -> bool:
        song = self._songs.get(songId)
        return song is not None and self._listener(userId).star(song)

    def unstarSong(self, userId: int, songId: int) -> bool:
        listener = self._listeners.get(userId)
        return listener is not None and listener.unstar(songId)

    def lastStarred(self, userId: int, n: int) -> List[str]:
        listener = self._listeners.get(userId)
        return listener.starred(n) if listener else []

    def _listener(self, user_id: int) -> Listener:
        """The user's listener, created the first time they show up."""
        if user_id not in self._listeners:
            self._listeners[user_id] = Listener()
        return self._listeners[user_id]
