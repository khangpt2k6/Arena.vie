class FileHostingService:
    def __init__(self):
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def add_file(self, name, size):
        raise NotImplementedError

    def get_file_size(self, name):
        raise NotImplementedError

    def delete_file(self, name):
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def find_files(self, prefix, suffix):
        """Up to ten strings shaped like 'name(size)'."""
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def add_user(self, user_id, capacity):
        raise NotImplementedError

    def add_file_by(self, user_id, name, size):
        raise NotImplementedError

    def merge_users(self, target_id, source_id):
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def backup_user(self, user_id):
        raise NotImplementedError

    def restore_user(self, user_id):
        raise NotImplementedError
