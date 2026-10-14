// An article is a title and a running score. A user is a Voter that
// remembers their vote on each article, the articles they flipped in order,
// and their last vote that changed something. A vote returns how far it moved
// the score, so the article side is one addition.

/** One user's votes: +1 or -1 per article, flips oldest first, last vote. */
class Voter {
  #votes = new Map() // article id -> +1 or -1
  #flips = [] // article ids, oldest flip first
  #last = ''

  /** Record a vote and return how much it moves the article's score. */
  cast(articleId, direction) {
    const before = this.#votes.get(articleId) ?? 0
    if (before === direction) return 0 // the same vote again changes nothing
    this.#votes.set(articleId, direction)
    if (before !== 0) this.#flips.push(articleId) // up to down or down to up
    this.#last = `${direction > 0 ? 'up' : 'down'} ${articleId}`
    return direction - before
  }

  lastFlips(k) {
    return this.#flips.slice(-k).reverse()
  }

  lastVote() {
    return this.#last
  }
}

class ArticleVotes {
  #titles = [] // article id - 1 -> title
  #scores = [] // article id - 1 -> upvotes minus downvotes
  #voters = new Map() // user id -> Voter

  // ---- level 1 ----------------------------------------------------------
  addArticle(title) {
    this.#titles.push(title)
    this.#scores.push(0)
    return this.#scores.length
  }

  upvote(userId, articleId) {
    return this.#vote(userId, articleId, 1)
  }

  downvote(userId, articleId) {
    return this.#vote(userId, articleId, -1)
  }

  getScore(articleId) {
    return this.#scores[articleId - 1]
  }

  // ---- level 2 ----------------------------------------------------------
  getLastFlips(userId, k) {
    return this.#voter(userId).lastFlips(k)
  }

  // ---- level 3 ----------------------------------------------------------
  getArticlesByScore() {
    const ids = this.#scores.map((_, index) => index + 1)
    return ids.sort((a, b) => this.#scores[b - 1] - this.#scores[a - 1] || a - b)
  }

  getUserLastVote(userId) {
    return this.#voter(userId).lastVote()
  }

  #vote(userId, articleId, direction) {
    this.#scores[articleId - 1] += this.#voter(userId).cast(articleId, direction)
    return this.#scores[articleId - 1]
  }

  #voter(userId) {
    if (!this.#voters.has(userId)) this.#voters.set(userId, new Voter())
    return this.#voters.get(userId)
  }
}
