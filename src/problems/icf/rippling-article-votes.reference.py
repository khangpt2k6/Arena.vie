# An article is a title and a running score. A user is a _Voter that
# remembers their vote on each article, the articles they flipped in order,
# and their last vote that changed something. A vote returns how far it moved
# the score, so the article side is one addition.
from typing import List


class _Voter:
    """One user's votes: +1 or -1 per article, flips oldest first, last vote."""

    def __init__(self):
        self._votes = {}  # article id -> +1 or -1
        self._flips = []  # article ids, oldest flip first
        self._last = ''

    def cast(self, article_id: int, direction: int) -> int:
        """Record a vote and return how much it moves the article's score."""
        before = self._votes.get(article_id, 0)
        if before == direction:
            return 0  # the same vote again changes nothing
        self._votes[article_id] = direction
        if before:
            self._flips.append(article_id)  # up to down or down to up
        self._last = '%s %d' % ('up' if direction > 0 else 'down', article_id)
        return direction - before

    def last_flips(self, k: int) -> List[int]:
        return self._flips[-k:][::-1]

    def last_vote(self) -> str:
        return self._last


class ArticleVotes:

    def __init__(self):
        self._titles = []  # article id - 1 -> title
        self._scores = []  # article id - 1 -> upvotes minus downvotes
        self._voters = {}  # user id -> _Voter

    # ---- level 1 ----------------------------------------------------------
    def addArticle(self, title: str) -> int:
        self._titles.append(title)
        self._scores.append(0)
        return len(self._scores)

    def upvote(self, userId: int, articleId: int) -> int:
        return self._vote(userId, articleId, 1)

    def downvote(self, userId: int, articleId: int) -> int:
        return self._vote(userId, articleId, -1)

    def getScore(self, articleId: int) -> int:
        return self._scores[articleId - 1]

    # ---- level 2 ----------------------------------------------------------
    def getLastFlips(self, userId: int, k: int) -> List[int]:
        return self._voter(userId).last_flips(k)

    # ---- level 3 ----------------------------------------------------------
    def getArticlesByScore(self) -> List[int]:
        ids = range(1, len(self._scores) + 1)
        return sorted(ids, key=lambda article_id: (-self._scores[article_id - 1], article_id))

    def getUserLastVote(self, userId: int) -> str:
        return self._voter(userId).last_vote()

    def _vote(self, user_id, article_id, direction):
        self._scores[article_id - 1] += self._voter(user_id).cast(article_id, direction)
        return self._scores[article_id - 1]

    def _voter(self, user_id):
        if user_id not in self._voters:
            self._voters[user_id] = _Voter()
        return self._voters[user_id]
