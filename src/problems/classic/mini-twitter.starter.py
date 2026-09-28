class Twitter:
    """Users post tweets, follow each other, and read a merged feed."""

    FEED_SIZE = 10

    def __init__(self) -> None:
        raise NotImplementedError

    def post(self, user: int, tweet_id: int) -> None:
        raise NotImplementedError

    def feed(self, user: int) -> list[int]:
        """The 10 most recent tweet ids from user and everyone user follows, newest first."""
        raise NotImplementedError

    def follow(self, follower: int, followee: int) -> None:
        raise NotImplementedError

    def unfollow(self, follower: int, followee: int) -> None:
        raise NotImplementedError
