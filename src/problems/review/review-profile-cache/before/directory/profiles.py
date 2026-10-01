"""Employee profiles for the company directory."""

from directory import db
from directory.models import Profile

PUBLIC_FIELDS = ("id", "name", "title", "team", "avatar_url")
PRIVATE_FIELDS = ("email", "phone", "home_address")
EDITABLE_FIELDS = ("title", "team", "avatar_url", "phone", "home_address")

SELECT_PROFILE = "SELECT * FROM profiles WHERE id = %s AND active"
SELECT_PROFILES = "SELECT * FROM profiles WHERE id = ANY(%s) AND active"


def can_see_private(viewer, user_id):
    return viewer.id == user_id or viewer.is_hr


def _to_profile(row, include_private):
    fields = PUBLIC_FIELDS + (PRIVATE_FIELDS if include_private else ())
    return Profile(**{name: row[name] for name in fields})


def get_profile(user_id, viewer):
    row = db.fetch_one(SELECT_PROFILE, (user_id,))
    if row is None:
        return None
    return _to_profile(row, can_see_private(viewer, user_id))


def list_profiles(user_ids, viewer):
    rows = db.fetch_all(SELECT_PROFILES, (list(user_ids),))
    return [_to_profile(row, can_see_private(viewer, row["id"])) for row in rows]


def update_profile(user_id, viewer, changes):
    if not can_see_private(viewer, user_id):
        raise PermissionError("you can only edit your own profile")
    allowed = {key: value for key, value in changes.items() if key in EDITABLE_FIELDS}
    db.update("profiles", user_id, allowed)


def deactivate(user_id, admin):
    if not admin.is_admin:
        raise PermissionError("admins only")
    db.execute("UPDATE profiles SET active = false WHERE id = %s", (user_id,))
