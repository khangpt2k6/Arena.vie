// Levels become ranks (NONE 0 up to FULL_ACCESS 4), so "the strongest grant"
// is a max. Grants are stored per page, one map for users and one for groups,
// and access walks from the page up through its parents, taking the max of
// what it meets. A page that stops inheriting ends the walk after itself.

const LEVELS = ['NONE', 'VIEW', 'COMMENT', 'EDIT', 'FULL_ACCESS']
const RANK = new Map(LEVELS.map((name, rank) => [name, rank]))
const TOP = 0

var PagePermissions = function() {
  this.parent = new Map() // page -> parent page, TOP for a top level page
  this.userGrants = new Map() // page -> Map(user -> rank)
  this.groupGrants = new Map() // page -> Map(group -> rank)
  this.groups = new Map() // user -> Set of groups
  this.isolated = new Set() // pages that stopped inheriting
}

function grantsOn(table, pageId) {
  let grants = table.get(pageId)
  if (grants === undefined) {
    grants = new Map()
    table.set(pageId, grants)
  }
  return grants
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} pageId
 * @param {number} parentId
 * @return {void}
 */
PagePermissions.prototype.addPage = function(pageId, parentId) {
  this.parent.set(pageId, parentId)
}

/**
 * @param {number} pageId
 * @param {string} user
 * @param {string} level
 * @return {void}
 */
PagePermissions.prototype.grant = function(pageId, user, level) {
  grantsOn(this.userGrants, pageId).set(user, RANK.get(level))
}

/**
 * @param {number} pageId
 * @param {string} user
 * @return {string}
 */
PagePermissions.prototype.access = function(pageId, user) {
  const groups = this.groups.get(user)
  let best = 0
  let page = pageId
  while (page !== TOP) {
    const grants = this.userGrants.get(page)
    if (grants !== undefined) best = Math.max(best, grants.get(user) ?? 0)
    const groupGrants = this.groupGrants.get(page)
    if (groupGrants !== undefined && groups !== undefined) {
      for (const group of groups) best = Math.max(best, groupGrants.get(group) ?? 0)
    }
    if (this.isolated.has(page)) break
    page = this.parent.get(page)
  }
  return LEVELS[best]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} user
 * @param {string} group
 * @return {void}
 */
PagePermissions.prototype.addToGroup = function(user, group) {
  if (!this.groups.has(user)) this.groups.set(user, new Set())
  this.groups.get(user).add(group)
}

/**
 * @param {string} user
 * @param {string} group
 * @return {void}
 */
PagePermissions.prototype.removeFromGroup = function(user, group) {
  const groups = this.groups.get(user)
  if (groups !== undefined) groups.delete(group)
}

/**
 * @param {number} pageId
 * @param {string} group
 * @param {string} level
 * @return {void}
 */
PagePermissions.prototype.grantGroup = function(pageId, group, level) {
  grantsOn(this.groupGrants, pageId).set(group, RANK.get(level))
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} pageId
 * @return {void}
 */
PagePermissions.prototype.stopInheriting = function(pageId) {
  this.isolated.add(pageId)
}

/**
 * @param {number} pageId
 * @param {number} newParentId
 * @return {boolean}
 */
PagePermissions.prototype.movePage = function(pageId, newParentId) {
  // Refuse to move a page under itself or under one of its descendants:
  // walking up from the new parent would meet the page.
  for (let page = newParentId; page !== TOP; page = this.parent.get(page)) {
    if (page === pageId) return false
  }
  this.parent.set(pageId, newParentId)
  return true
}
