class TrieNode:
    """One node of the trie: its children by character, plus whatever you need."""

    def __init__(self) -> None:
        raise NotImplementedError


class Autocomplete:
    """Suggests the most counted phrases that start with a prefix."""

    def __init__(self) -> None:
        raise NotImplementedError

    def add(self, phrase: str, count: int = 1) -> int:
        """Add count to the phrase and return its new count."""
        raise NotImplementedError

    def suggest(self, prefix: str) -> list[str]:
        """At most 3 phrases that start with prefix, highest count first."""
        raise NotImplementedError

    def remove(self, phrase: str) -> bool:
        """Delete the phrase. True if it was stored."""
        raise NotImplementedError
