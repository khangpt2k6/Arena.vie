class IncidentDesk:
    """Routes each incident to a team, then to the least busy agent on it."""

    TRIAGE = 'triage'

    def __init__(self) -> None:
        raise NotImplementedError

    def add_route(self, category: str, team: str) -> None:
        """Send future incidents of this category to this team."""
        raise NotImplementedError

    def add_agent(self, agent: str, team: str) -> bool:
        """Add a new agent to a team, then return True. Names are unique."""
        raise NotImplementedError

    def open(self, incident_id: str, category: str, priority: int, at: int) -> str | None:
        """Open an incident and return the agent who gets it, or None."""
        raise NotImplementedError

    def resolve(self, incident_id: str) -> bool:
        """Close an incident. True if it was open."""
        raise NotImplementedError

    def assignee(self, incident_id: str) -> str | None:
        """The agent who has (or had) this incident, or None."""
        raise NotImplementedError

    def queue(self, agent: str) -> list[str]:
        """The agent's open incidents, most urgent first."""
        raise NotImplementedError

    def unassigned(self) -> list[str]:
        """Open incidents nobody has yet, most urgent first."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------

    def overdue(self, at: int) -> list[str]:
        """Open incidents whose SLA deadline is at or before at."""
        raise NotImplementedError
