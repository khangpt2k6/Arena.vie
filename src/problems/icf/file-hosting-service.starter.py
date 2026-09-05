class FileHostingService:
    def __init__(self) -> None:
        raise NotImplementedError

    def add_file(self, name: str, size: int) -> bool:
        raise NotImplementedError

    def get_file_size(self, name: str) -> int | None:
        raise NotImplementedError

    def delete_file(self, name: str) -> int | None:
        raise NotImplementedError
