from profiles.store import ProfileStore

DATABASE = {user: {"id": user, "name": user.title()} for user in ["ana", "bo", "cy", "di", "ed"]}

# Ana is on almost every page. Everyone else shows up now and then.
TRAFFIC = ["ana", "bo", "ana", "cy", "ana", "di", "ana", "ed", "ana", "bo", "ana"]


def main():
    store = ProfileStore(DATABASE, capacity=2)
    for user in TRAFFIC:
        store.get(user)
    print(f"{len(TRAFFIC)} requests, {store.reads} database reads")


if __name__ == "__main__":
    main()
