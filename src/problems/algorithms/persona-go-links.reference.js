// One Map from alias to link record serves every level. Aliases are
// lowercased once, at the door, so "Docs" and "docs" land on the same key.
// Sessions are a second Map from token to user. The analytics read the same
// records the redirects write, so nothing has to be kept in sync by hand.

const hasScheme = (url) => url.startsWith('http://') || url.startsWith('https://')

class GoLinks {
  constructor() {
    this.links = new Map() // alias -> { url, owner, visits }
    this.sessions = new Map() // token -> user
    this.issued = 0
  }

  add(alias, url, owner) {
    const key = alias.toLowerCase()
    if (this.links.has(key) || !hasScheme(url)) return false
    this.links.set(key, { url, owner, visits: 0 })
    return true
  }

  // ---- level 1 ----------------------------------------------------------
  create(alias, url) {
    return this.add(alias, url, '')
  }

  visit(alias) {
    const link = this.links.get(alias.toLowerCase())
    if (link === undefined) return ''
    link.visits += 1
    return link.url
  }

  remove(alias) {
    return this.links.delete(alias.toLowerCase())
  }

  // ---- level 2 ----------------------------------------------------------
  signIn(user) {
    this.issued += 1
    const token = 's' + this.issued
    this.sessions.set(token, user)
    return token
  }

  signOut(session) {
    return this.sessions.delete(session)
  }

  createAs(session, alias, url) {
    const user = this.sessions.get(session)
    if (user === undefined) return false
    return this.add(alias, url, user)
  }

  removeAs(session, alias) {
    const user = this.sessions.get(session)
    const key = alias.toLowerCase()
    const link = this.links.get(key)
    if (user === undefined || link === undefined || link.owner !== user) return false
    this.links.delete(key)
    return true
  }

  ownerOf(alias) {
    const link = this.links.get(alias.toLowerCase())
    return link === undefined ? '' : link.owner
  }

  // ---- level 3 ----------------------------------------------------------
  topLinks(k) {
    const ranked = [...this.links.entries()].sort(
      (a, b) => b[1].visits - a[1].visits || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
    )
    return ranked.slice(0, k).map(([alias]) => alias)
  }

  linksBy(user) {
    const owned = []
    for (const [alias, link] of this.links) if (link.owner === user) owned.push(alias)
    return owned.sort()
  }
}
