# One small object per employee, mapping each resource to the set of access
# types held on it. A resource whose set empties is dropped, so the map's keys
# are exactly the resources the employee can reach and retrieveResources only
# has to sort them.
from typing import Dict, List, Optional, Set

# The only valid types, in the order retrieveAccess reports them.
ACCESS_TYPES = ('READ', 'WRITE', 'ADMIN')


class EmployeeAccess:
    """What one employee holds, resource by resource."""

    def __init__(self):
        self._held: Dict[str, Set[str]] = {}

    def grant(self, resource_id: str, access_type: str) -> bool:
        held = self._held.setdefault(resource_id, set())
        if access_type in held:
            return False
        held.add(access_type)
        return True

    def revoke(self, resource_id: str, access_type: Optional[str]) -> bool:
        """Drop one type, or every type when access_type is None."""
        held = self._held.get(resource_id)
        if held is None or (access_type is not None and access_type not in held):
            return False
        if access_type is None:
            held.clear()
        else:
            held.remove(access_type)
        if not held:
            del self._held[resource_id]
        return True

    def types_on(self, resource_id: str) -> List[str]:
        held = self._held.get(resource_id, set())
        return [access_type for access_type in ACCESS_TYPES if access_type in held]

    def resources(self) -> List[str]:
        return sorted(self._held)


class AccessManager:

    def __init__(self):
        self._employees: Dict[str, EmployeeAccess] = {}

    # ---- level 1 ----------------------------------------------------------
    def grantAccess(self, employeeId: str, resourceId: str, accessType: str) -> bool:
        if accessType not in ACCESS_TYPES:
            return False
        employee = self._employees.setdefault(employeeId, EmployeeAccess())
        return employee.grant(resourceId, accessType)

    def retrieveAccess(self, employeeId: str, resourceId: str) -> List[str]:
        employee = self._employees.get(employeeId)
        return employee.types_on(resourceId) if employee else []

    def retrieveResources(self, employeeId: str) -> List[str]:
        employee = self._employees.get(employeeId)
        return employee.resources() if employee else []

    # ---- level 2 ----------------------------------------------------------
    def revokeAccess(self, employeeId: str, resourceId: str, accessType: Optional[str]) -> bool:
        # None means every type. Any other value has to be a real type.
        if accessType is not None and accessType not in ACCESS_TYPES:
            return False
        employee = self._employees.get(employeeId)
        return employee is not None and employee.revoke(resourceId, accessType)
