class ArticleVotes:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addArticle(self, title: str) -> int:
        pass

    def upvote(self, userId: int, articleId: int) -> int:
        pass

    def downvote(self, userId: int, articleId: int) -> int:
        pass

    def getScore(self, articleId: int) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def getLastFlips(self, userId: int, k: int) -> List[int]:
        pass

    # ---- level 3 ----------------------------------------------------------
    def getArticlesByScore(self) -> List[int]:
        pass

    def getUserLastVote(self, userId: int) -> str:
        pass
