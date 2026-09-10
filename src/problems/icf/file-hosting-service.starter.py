class File:
    """One stored file. An owner arrives with users, in a later level."""

    def __init__(self, name: str, size: int, owner=None) -> None:
        self.name = name
        self.size = int(size)
        self.owner = owner


class FileHostingService:
    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def add_file(self, name: str, size: int) -> bool:
        raise NotImplementedError

    def get_file_size(self, name: str) -> int | None:
        raise NotImplementedError

    def delete_file(self, name: str) -> int | None:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def find_files(self, prefix: str, suffix: str) -> list[str]:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def add_user(self, user_id: str, capacity: int) -> int | None:
        raise NotImplementedError

    def add_file_by(self, user_id: str, name: str, size: int) -> int | None:
        raise NotImplementedError

    def merge_users(self, target_id: str, source_id: str) -> int | None:
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def backup_user(self, user_id: str) -> int | None:
        raise NotImplementedError

    def restore_user(self, user_id: str) -> int | None:
        raise NotImplementedError
