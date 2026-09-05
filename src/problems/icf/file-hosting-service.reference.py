TOP_RESULTS = 10


class File:
    def __init__(self, name, size, owner=None):
        self.name = name
        self.size = int(size)
        self.owner = owner


class User:
    """A user with their own quota. It tracks its own used space."""

    def __init__(self, user_id, capacity):
        self.user_id = user_id
        self.capacity = int(capacity)
        self.used = 0
        self.file_names = set()
        self._backup = None

    @property
    def remaining(self):
        return self.capacity - self.used

    def can_fit(self, size):
        return self.remaining >= size

    def attach(self, file):
        self.file_names.add(file.name)
        self.used += file.size

    def detach(self, file):
        self.file_names.discard(file.name)
        self.used -= file.size

    @property
    def has_backup(self):
        return self._backup is not None

    def snapshot(self, sizes):
        self._backup = dict(sizes)
        return len(self._backup)

    def saved_files(self):
        return dict(self._backup or {})


class FileHostingService:
    def __init__(self):
        self._files = {}
        self._users = {}

    # ---- level 1 ----------------------------------------------------------
    def add_file(self, name, size):
        if name in self._files:
            return False
        self._files[name] = File(name, size)
        return True

    def get_file_size(self, name):
        file = self._files.get(name)
        return file.size if file else None

    def delete_file(self, name):
        file = self._files.pop(name, None)
        if file is None:
            return None
        if file.owner is not None:
            self._users[file.owner].detach(file)
        return file.size

    # ---- level 2 ----------------------------------------------------------
    def find_files(self, prefix, suffix):
        matches = [
            file
            for file in self._files.values()
            if file.name.startswith(prefix) and file.name.endswith(suffix)
        ]
        matches.sort(key=lambda file: (-file.size, file.name))
        return ["%s(%d)" % (f.name, f.size) for f in matches[:TOP_RESULTS]]

    # ---- level 3 ----------------------------------------------------------
    def add_user(self, user_id, capacity):
        if user_id in self._users:
            return None
        self._users[user_id] = User(user_id, capacity)
        return int(capacity)

    def add_file_by(self, user_id, name, size):
        user = self._users.get(user_id)
        if user is None or name in self._files:
            return None
        size = int(size)
        if not user.can_fit(size):
            return None
        file = File(name, size, user_id)
        self._files[name] = file
        user.attach(file)
        return user.remaining

    def merge_users(self, target_id, source_id):
        if target_id == source_id:
            return None
        target = self._users.get(target_id)
        source = self._users.get(source_id)
        if target is None or source is None:
            return None
        for name in sorted(source.file_names):
            file = self._files[name]
            source.detach(file)
            file.owner = target_id
            target.attach(file)
        target.capacity += source.capacity
        del self._users[source_id]
        return target.remaining

    # ---- level 4 ----------------------------------------------------------
    def backup_user(self, user_id):
        user = self._users.get(user_id)
        if user is None:
            return None
        sizes = {name: self._files[name].size for name in user.file_names}
        return user.snapshot(sizes)

    def restore_user(self, user_id):
        user = self._users.get(user_id)
        if user is None or not user.has_backup:
            return None
        saved = user.saved_files()
        for name in list(user.file_names):
            self.delete_file(name)
        restored = 0
        for name in sorted(saved):
            if name in self._files:
                # Someone else claimed this name after the backup was taken.
                continue
            file = File(name, saved[name], user_id)
            self._files[name] = file
            user.attach(file)
            restored += 1
        return restored
