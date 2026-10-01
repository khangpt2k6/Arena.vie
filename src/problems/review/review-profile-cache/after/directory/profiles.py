"""Employee profiles for the company directory, behind a read-through cache."""

import logging

from directory import db
from directory.cache import TTLCache
from directory.models import Profile

log = logging.getLogger(__name__)

PUBLIC_FIELDS = ("id", "name", "title", "team", "avatar_url")
PRIVATE_FIELDS = ("email", "phone", "home_address")
EDITABLE_FIELDS = ("title", "team", "avatar_url", "phone", "home_address")

SELECT_PROFILE = "SELECT * FROM profiles WHERE id = %s AND active"

# The directory runs as a single process, so every request shares this one.
_profiles = TTLCache(ttl_seconds=300)


def can_see_private(viewer, user_id):
    return viewer.id == user_id or viewer.is_hr


def _to_profile(row, include_private):
    fields = PUBLIC_FIELDS + (PRIVATE_FIELDS if include_private else ())
    return Profile(**{name: row[name] for name in fields})


def _key(user_id):
    return f"profile:{user_id}"


def _load(user_id, viewer):
    row = db.fetch_one(SELECT_PROFILE, (user_id,))
    if row is None:
        return None
    return _to_profile(row, can_see_private(viewer, user_id))


def get_profile(user_id, viewer):
    key = _key(user_id)
    profile = _profiles.get(key)
    if profile is None:
        profile = _load(user_id, viewer)
        if profile is not None:
            _profiles.set(key, profile)
    return profile


def get_profiles(user_ids, viewer):
    """Profiles for every id that exists, in the order asked for.

    Goes through get_profile, so batch reads share the cache too.
    """
    found = (get_profile(user_id, viewer) for user_id in user_ids)
    return [profile for profile in found if profile is not None]


def update_profile(user_id, viewer, changes):
    if not can_see_private(viewer, user_id):
        raise PermissionError("you can only edit your own profile")
    allowed = {key: value for key, value in changes.items() if key in EDITABLE_FIELDS}
    log.info("updating profile %s with %s", user_id, allowed)
    db.update("profiles", user_id, allowed)
    _profiles.delete(_key(user_id))


def deactivate(user_id, admin):
    if not admin.is_admin:
        raise PermissionError("admins only")
    db.execute(
        "UPDATE profiles SET active = false, deactivated_at = now() WHERE id = %s",
        (user_id,),
    )
