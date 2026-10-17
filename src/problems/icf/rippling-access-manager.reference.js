// One small object per employee, mapping each resource to the set of access
// types held on it. A resource whose set empties is dropped, so the map's keys
// are exactly the resources the employee can reach and retrieveResources only
// has to sort them.

// The only valid types, in the order retrieveAccess reports them.
const ACCESS_TYPES = ['READ', 'WRITE', 'ADMIN']

/** What one employee holds, resource by resource. */
class EmployeeAccess {
  #held = new Map()

  grant(resourceId, accessType) {
    if (!this.#held.has(resourceId)) this.#held.set(resourceId, new Set())
    const held = this.#held.get(resourceId)
    if (held.has(accessType)) return false
    held.add(accessType)
    return true
  }

  /** Drop one type, or every type when accessType is null. */
  revoke(resourceId, accessType) {
    const held = this.#held.get(resourceId)
    if (held === undefined || (accessType !== null && !held.has(accessType))) return false
    if (accessType === null) held.clear()
    else held.delete(accessType)
    if (held.size === 0) this.#held.delete(resourceId)
    return true
  }

  typesOn(resourceId) {
    const held = this.#held.get(resourceId) ?? new Set()
    return ACCESS_TYPES.filter((accessType) => held.has(accessType))
  }

  resources() {
    return [...this.#held.keys()].sort()
  }
}

class AccessManager {
  #employees = new Map()

  // ---- level 1 ----------------------------------------------------------
  grantAccess(employeeId, resourceId, accessType) {
    if (!ACCESS_TYPES.includes(accessType)) return false
    if (!this.#employees.has(employeeId)) this.#employees.set(employeeId, new EmployeeAccess())
    return this.#employees.get(employeeId).grant(resourceId, accessType)
  }

  retrieveAccess(employeeId, resourceId) {
    const employee = this.#employees.get(employeeId)
    return employee ? employee.typesOn(resourceId) : []
  }

  retrieveResources(employeeId) {
    const employee = this.#employees.get(employeeId)
    return employee ? employee.resources() : []
  }

  // ---- level 2 ----------------------------------------------------------
  revokeAccess(employeeId, resourceId, accessType) {
    // null means every type. Any other value has to be a real type.
    if (accessType !== null && !ACCESS_TYPES.includes(accessType)) return false
    const employee = this.#employees.get(employeeId)
    return employee !== undefined && employee.revoke(resourceId, accessType)
  }
}
