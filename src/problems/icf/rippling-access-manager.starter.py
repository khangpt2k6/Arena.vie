class AccessManager:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def grantAccess(self, employeeId: str, resourceId: str, accessType: str) -> bool:
        pass

    def retrieveAccess(self, employeeId: str, resourceId: str) -> List[str]:
        pass

    def retrieveResources(self, employeeId: str) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def revokeAccess(self, employeeId: str, resourceId: str, accessType: Optional[str]) -> bool:
        pass


# Your AccessManager object will be instantiated and called as such:
# obj = AccessManager()
# param_1 = obj.grantAccess(employeeId, resourceId, accessType)
# param_2 = obj.retrieveAccess(employeeId, resourceId)
# param_3 = obj.retrieveResources(employeeId)
# param_4 = obj.revokeAccess(employeeId, resourceId, accessType)
