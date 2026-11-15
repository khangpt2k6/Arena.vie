class Incident:
    """One ticket. It remembers who has it, even after it is resolved."""

    def __init__(self, incident_id, team, priority, opened, deadline):
        self.id = incident_id
        self.team = team
        self.priority = priority
        self.opened = opened
        self.deadline = deadline
        self.agent = None
        self.open = True

    def order(self):
        """How a queue sorts: most urgent first, then oldest, then id."""
        return (self.priority, self.opened, self.id)


class IncidentDesk:
    """Routes each incident to a team, then to the least busy agent on it.

    The desk owns three lookups: category to team, agent to team, and id to
    incident. Load is counted from the incidents themselves, so it can never
    drift out of step with what is actually open.
    """

    TRIAGE = 'triage'
    SLA = {1: 4, 2: 8, 3: 24, 4: 72}

    def __init__(self):
        self._routes = {}      # category -> team
        self._agents = {}      # agent -> team
        self._incidents = {}   # id -> Incident

    def add_route(self, category, team):
        self._routes[category] = team

    def add_agent(self, agent, team):
        if agent in self._agents:
            return False
        self._agents[agent] = team
        # A new agent picks up everything their team had waiting.
        for incident in self._incidents.values():
            if incident.open and incident.agent is None and incident.team == team:
                incident.agent = agent
        return True

    def _load(self, agent):
        return sum(1 for incident in self._incidents.values()
                   if incident.open and incident.agent == agent)

    def _pick(self, team):
        members = [agent for agent, home in self._agents.items() if home == team]
        if not members:
            return None
        return min(members, key=lambda agent: (self._load(agent), agent))

    def open(self, incident_id, category, priority, at):
        if incident_id in self._incidents:
            raise ValueError('incident already exists')
        if priority not in self.SLA:
            raise ValueError('priority must be 1 to 4')
        team = self._routes.get(category, self.TRIAGE)
        incident = Incident(incident_id, team, priority, at, at + self.SLA[priority])
        incident.agent = self._pick(team)
        self._incidents[incident_id] = incident
        return incident.agent

    def _get(self, incident_id):
        incident = self._incidents.get(incident_id)
        if incident is None:
            raise ValueError('unknown incident')
        return incident

    def resolve(self, incident_id):
        incident = self._get(incident_id)
        if not incident.open:
            return False
        incident.open = False
        return True

    def assignee(self, incident_id):
        return self._get(incident_id).agent

    def _sorted_ids(self, incidents, key):
        return [incident.id for incident in sorted(incidents, key=key)]

    def queue(self, agent):
        if agent not in self._agents:
            raise ValueError('unknown agent')
        mine = [incident for incident in self._incidents.values()
                if incident.open and incident.agent == agent]
        return self._sorted_ids(mine, Incident.order)

    def unassigned(self):
        waiting = [incident for incident in self._incidents.values()
                   if incident.open and incident.agent is None]
        return self._sorted_ids(waiting, Incident.order)

    def overdue(self, at):
        late = [incident for incident in self._incidents.values()
                if incident.open and incident.deadline <= at]
        return self._sorted_ids(late, lambda incident: (incident.deadline, incident.id))
