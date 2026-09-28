import heapq


class Twitter:
    """Tweets are kept per user, and a feed merges only the newest few.

    Every post takes the next number from one counter shared by all users, so
    that number is the global post order. Each user's list is in post order,
    oldest first, which makes the newest tweet the last element.

    A feed seeds a heap with the newest tweet of each source (the reader and
    everyone they follow), pops the newest, and pushes the next older tweet
    from the same source, until it has FEED_SIZE ids. post, follow and
    unfollow are O(1). feed is O(F + FEED_SIZE log F) for F sources, and never
    touches the tweets it does not return.
    """

    FEED_SIZE = 10

    def __init__(self):
        self._clock = 0
        self._tweets = {}
        self._following = {}

    def post(self, user, tweet_id):
        self._clock += 1
        self._tweets.setdefault(user, []).append((self._clock, tweet_id))

    def feed(self, user):
        heap = [
            self._entry(source, len(self._tweets[source]) - 1)
            for source in self._sources(user)
            if self._tweets.get(source)
        ]
        heapq.heapify(heap)
        ids = []
        while heap and len(ids) < self.FEED_SIZE:
            _, tweet_id, source, index = heapq.heappop(heap)
            ids.append(tweet_id)
            if index > 0:
                heapq.heappush(heap, self._entry(source, index - 1))
        return ids

    def follow(self, follower, followee):
        if follower != followee:
            self._following.setdefault(follower, set()).add(followee)

    def unfollow(self, follower, followee):
        self._following.get(follower, set()).discard(followee)

    def _sources(self, user):
        """The reader plus everyone they follow. The reader is never stored as a followee."""
        return {user} | self._following.get(user, set())

    def _entry(self, source, index):
        """A heap entry for one tweet. The time is negated so the min heap pops the newest."""
        time, tweet_id = self._tweets[source][index]
        return (-time, tweet_id, source, index)
