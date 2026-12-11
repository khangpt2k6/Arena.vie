from collections import deque

MAX_ATTEMPTS = 3


class MazeRunner:
    """Finds the way out of a maze whose rooms are URLs.

    The maze is a graph you can only see one room at a time, and every look
    costs a request. So the search is a plain breadth first search, and the
    care goes into two places: never asking for a room twice, and giving every
    kind of failed request one shape, a room with no way on.
    """

    def __init__(self, client):
        self._client = client

    def find_exit(self, start_url):
        # A URL goes into `seen` when it is queued, not when it is read.
        # Otherwise two rooms that both point at a third would queue it twice.
        seen = {start_url}
        queue = deque([start_url])
        while queue:
            url = queue.popleft()
            room = self._read(url)
            if room is None:
                continue
            if room.get('is_exit'):
                return url
            for neighbor in room.get('neighbors') or []:
                if neighbor not in seen:
                    seen.add(neighbor)
                    queue.append(neighbor)
        return None

    def _read(self, url):
        """The room at `url` as a dict, or None for a room that is a dead end.

        A 5xx is worth another try, up to MAX_ATTEMPTS requests in total.
        Any other failure is final, and so is a body that is not an object.
        """
        for _attempt in range(MAX_ATTEMPTS):
            status, body = self._client.get(url)
            if status == 200:
                return body if isinstance(body, dict) else None
            if not 500 <= status < 600:
                return None
        return None
