class StringCodec:
    def __init__(self) -> None:
        pass

    # ---- level 1 ----------------------------------------------------------
    def expand(self, s: str) -> str:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def compress(self, s: str) -> str:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def decode(self, s: str) -> str:
        raise NotImplementedError
