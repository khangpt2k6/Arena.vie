"""A short session against the blob service, on a clock that only moves when told.

    python main.py            upload, read back, list, and one refused write
    python main.py --cache    also read properties twice and print cache stats (stage 2)
"""

import argparse

from blobs.app import build_service
from blobs.clock import ManualClock
from blobs.errors import StorageError

START = 1_790_000_000   # a second in 2026; times are printed relative to it
SETTINGS = ("configs", "deploy/settings.json")


def show(props) -> None:
    when = props.last_modified - START
    print(f"  {props.path:<30} {props.size:>3} B  etag {props.etag}  at +{when}s")


def attempt(label, action) -> None:
    try:
        action()
    except StorageError as error:
        print(f"  {label}: {error.status} {error.code}")
    else:
        print(f"  {label}: ok")


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description="Run a short blob service session.")
    parser.add_argument("--cache", action="store_true", help="read properties through the cache")
    args = parser.parse_args(argv)

    clock = ManualClock(START)
    service = build_service(clock=clock)

    print("Upload two config files")
    first = service.put_blob(*SETTINGS, b'{"replicas": 3}', content_type="application/json")
    show(first)
    clock.advance(4)
    show(service.put_blob("configs", "deploy/flags.json", b'{"beta": false}'))

    clock.advance(6)
    print("\nA deploy edits settings.json with if_match")
    show(service.put_blob(*SETTINGS, b'{"replicas": 12}', if_match=first.etag))
    attempt(
        "a second deploy still holding the first ETag",
        lambda: service.put_blob(*SETTINGS, b'{"replicas": 4}', if_match=first.etag),
    )
    print(f"  content now {service.get_blob(*SETTINGS).content.decode()}")

    print("\nconfigs holds")
    for props in service.list_blobs("configs"):
        show(props)

    if args.cache:
        print("\nTwo HEADs of settings.json")
        service.get_properties(*SETTINGS)
        show(service.get_properties(*SETTINGS))
        print(f"  {service.cache.stats()}")


if __name__ == "__main__":
    main()
