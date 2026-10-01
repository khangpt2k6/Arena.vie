from unittest import mock

from directory import profiles
from directory.cache import TTLCache

ROW = {
    "id": "u2",
    "name": "Sam Ortiz",
    "title": "Engineer",
    "team": "Payments",
    "avatar_url": "https://cdn.example.com/u2.png",
    "email": "sam@example.com",
    "phone": "555-0102",
    "home_address": "12 Elm St",
}


def test_get_returns_what_was_set():
    cache = TTLCache(ttl_seconds=60)
    cache.set("a", 1)
    assert cache.get("a") == 1


def test_entries_expire():
    cache = TTLCache(ttl_seconds=0)
    cache.set("a", 1)
    assert cache.get("a") is None


def test_delete_forgets_the_entry():
    cache = TTLCache(ttl_seconds=60)
    cache.set("a", 1)
    cache.delete("a")
    assert cache.get("a") is None


def test_second_read_skips_the_database():
    profiles._profiles.clear()
    viewer = mock.Mock(id="u1", is_hr=False)
    with mock.patch.object(profiles.db, "fetch_one", return_value=ROW) as fetch_one:
        first = profiles.get_profile("u2", viewer)
        second = profiles.get_profile("u2", viewer)

    assert first == second
    assert fetch_one.call_count == 1
