import heapq
from bisect import bisect_left


class Twitter:
    """Tweets are kept per user, and a feed merges only the newest few.

    Every post takes the next number from one counter shared by all users, so
    that number is the global post order. Each user's list is in post order,
    oldest first, which makes the newest tweet the last element.

    A feed seeds a heap with the newest tweet of each source (the reader and
    everyone they follow) that is older than a cutoff, pops the newest, and
    pushes the next older tweet from the same source, until it has FEED_SIZE
    ids. The first page uses "now" as the cutoff. A later page uses the post
    time of the cursor tweet, found per source with a binary search, so a page
    costs O(F log T + FEED_SIZE log F) for F sources and never walks the tweets
    it skips.
    """

    FEED_SIZE = 10

    def __init__(self):
        self._clock = 0
        self._tweets = {}
        self._posted_at = {}
        self._following = {}

    def post(self, user, tweet_id):
        self._clock += 1
        self._tweets.setdefault(user, []).append((self._clock, tweet_id))
        self._posted_at[tweet_id] = self._clock

    def feed(self, user):
        return self._merge(user, self._clock + 1)

    def feed_before(self, user, tweet_id):
        return self._merge(user, self._posted_at[tweet_id])

    def follow(self, follower, followee):
        if follower != followee:
            self._following.setdefault(follower, set()).add(followee)

    def unfollow(self, follower, followee):
        self._following.get(follower, set()).discard(followee)

    def _merge(self, user, cutoff):
        """Up to FEED_SIZE ids from user's sources posted before cutoff, newest first."""
        heap = []
        for source in self._sources(user):
            # (cutoff,) sorts before every (cutoff, tweet_id), so this is the
            # first tweet at or after the cutoff. The one before it is the start.
            index = bisect_left(self._tweets.get(source, []), (cutoff,)) - 1
            if index >= 0:
                heap.append(self._entry(source, index))
        heapq.heapify(heap)
        ids = []
        while heap and len(ids) < self.FEED_SIZE:
            _, tweet_id, source, index = heapq.heappop(heap)
            ids.append(tweet_id)
            if index > 0:
                heapq.heappush(heap, self._entry(source, index - 1))
        return ids

    def _sources(self, user):
        """The reader plus everyone they follow. The reader is never stored as a followee."""
        return {user} | self._following.get(user, set())

    def _entry(self, source, index):
        """A heap entry for one tweet. The time is negated so the min heap pops the newest."""
        time, tweet_id = self._tweets[source][index]
        return (-time, tweet_id, source, index)
