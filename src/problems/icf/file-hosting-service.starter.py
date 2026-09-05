TOP_RESULTS = 10


class File:
    def __init__(self, name, size, owner=None):
        self.name = name
        self.size = int(size)
        self.owner = owner


class User:
    """Mot nguoi dung co han muc rieng."""

    def __init__(self, user_id, capacity):
        self.user_id = user_id
        self.capacity = int(capacity)
        self.used = 0
        self.file_names = set()

    @property
    def remaining(self):
        raise NotImplementedError

    def attach(self, file):
        raise NotImplementedError

    def detach(self, file):
        raise NotImplementedError


class FileHostingService:
    def __init__(self):
        self._files = {}
        self._users = {}

    def add_file(self, name, size):
        raise NotImplementedError

    def get_file_size(self, name):
        raise NotImplementedError

    def delete_file(self, name):
        raise NotImplementedError

    def find_files(self, prefix, suffix):
        raise NotImplementedError

    def add_user(self, user_id, capacity):
        raise NotImplementedError

    def add_file_by(self, user_id, name, size):
        raise NotImplementedError

    def merge_users(self, target_id, source_id):
        raise NotImplementedError

    def backup_user(self, user_id):
        raise NotImplementedError

    def restore_user(self, user_id):
        raise NotImplementedError
