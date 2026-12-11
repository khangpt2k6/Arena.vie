class MazeRunner:
    """Finds the way out of a maze whose rooms are URLs."""

    def __init__(self, client):
        raise NotImplementedError

    def find_exit(self, start_url):
        """The URL of the nearest exit room, or None if no exit can be reached."""
        raise NotImplementedError
