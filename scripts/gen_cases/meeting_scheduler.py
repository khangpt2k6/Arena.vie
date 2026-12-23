"""Hidden cases for meeting-scheduler.

Commands: New | Room id capacity | Book id start end attendees |
Cancel id | Move id start end | Avail start end attendees | Sched roomId

Part 2 adds move, so a case that sends a Move line is level 2 and every
other case is level 1.
"""


def targeted():
    return [
        ("No rooms at all", [
            "New", "Book m1 9 10 1", "Avail 9 10 1", "Sched r1", "Cancel m1",
        ]),
        ("A second room with the same capacity", [
            "New", "Room r2 4", "Room r1 4", "Book m1 9 10 2", "Sched r1",
            "Sched r2",
        ]),
        ("Smallest fitting room wins", [
            "New", "Room big 50", "Room mid 10", "Room small 2",
            "Book m1 9 10 2", "Book m2 9 10 5", "Book m3 9 10 20",
            "Sched small", "Sched mid", "Sched big",
        ]),
        ("Capacity ties break on the room id", [
            "New", "Room rb 8", "Room ra 8", "Room rc 8", "Book m1 9 10 3",
            "Book m2 9 10 3", "Book m3 9 10 3", "Book m4 9 10 3",
            "Sched ra", "Sched rb", "Sched rc",
        ]),
        ("Exactly at capacity fits", [
            "New", "Room r1 3", "Book m1 9 10 3", "Book m2 10 11 4",
            "Sched r1",
        ]),
        ("Half open intervals never clash", [
            "New", "Room r1 4", "Book m1 9 10 1", "Book m2 10 11 1",
            "Book m3 11 12 1", "Sched r1", "Avail 9 12 1",
        ]),
        ("An overlap by one hour is refused", [
            "New", "Room r1 4", "Book m1 9 11 1", "Book m2 10 12 1",
            "Book m3 8 10 1", "Sched r1",
        ]),
        ("A meeting inside another is refused", [
            "New", "Room r1 4", "Book m1 9 17 1", "Book m2 12 13 1",
            "Book m3 9 17 1", "Sched r1",
        ]),
        ("An end at or before the start is refused", [
            "New", "Room r1 4", "Book m1 10 10 1", "Book m2 10 9 1",
            "Book m3 0 0 1", "Sched r1", "Avail 10 10 1",
        ]),
        ("More attendees than any room holds", [
            "New", "Room r1 4", "Room r2 6", "Book m1 9 10 7",
            "Book m2 9 10 6", "Sched r2", "Avail 9 10 7",
        ]),
        ("A meeting id can only be booked once", [
            "New", "Room r1 4", "Room r2 4", "Book m1 9 10 1",
            "Book m1 11 12 1", "Sched r1", "Sched r2",
        ]),
        ("A cancelled id can be booked again", [
            "New", "Room r1 4", "Book m1 9 10 1", "Cancel m1",
            "Book m1 11 12 1", "Sched r1",
        ]),
        ("Cancelling frees the slot for someone else", [
            "New", "Room r1 4", "Book m1 9 11 1", "Book m2 10 12 1",
            "Cancel m1", "Book m2 10 12 1", "Sched r1",
        ]),
        ("Availability is sorted and skips full rooms", [
            "New", "Room rc 4", "Room ra 4", "Room rb 4", "Avail 9 10 1",
            "Book m1 9 10 1", "Avail 9 10 1", "Book m2 9 10 1",
            "Avail 9 10 1", "Book m3 9 10 1", "Avail 9 10 1",
        ]),
        ("Availability respects capacity", [
            "New", "Room small 2", "Room mid 5", "Room big 9",
            "Avail 9 10 1", "Avail 9 10 3", "Avail 9 10 6", "Avail 9 10 10",
        ]),
        ("Availability ignores meetings that do not overlap", [
            "New", "Room r1 4", "Book m1 9 10 1", "Avail 10 11 1",
            "Avail 8 9 1", "Avail 9 10 1", "Avail 8 11 1",
        ]),
        ("Schedule is sorted by start time", [
            "New", "Room r1 4", "Book c 15 16 1", "Book a 9 10 1",
            "Book b 12 13 1", "Sched r1",
        ]),
        ("Move inside the same room over its own slot", [
            "New", "Room r1 4", "Book m1 9 12 1", "Move m1 10 11",
            "Sched r1", "Move m1 9 12", "Sched r1",
        ]),
        ("Move to a completely different time", [
            "New", "Room r1 4", "Book m1 9 10 1", "Move m1 15 16",
            "Sched r1", "Avail 9 10 1",
        ]),
        ("A move that cannot fit leaves the meeting alone", [
            "New", "Room r1 4", "Book m1 9 10 1", "Book m2 11 12 1",
            "Move m1 11 12", "Sched r1", "Move m1 11 11", "Sched r1",
        ]),
        ("A move may land in another room", [
            "New", "Room small 2", "Room big 9", "Book m1 9 10 1",
            "Book m2 11 12 1", "Move m2 9 10", "Sched small", "Sched big",
        ]),
        ("A move keeps the attendee count", [
            "New", "Room small 2", "Room big 8", "Book m1 9 10 5",
            "Sched big", "Move m1 13 14", "Sched big", "Sched small",
        ]),
        ("Moving back and forth", [
            "New", "Room r1 4", "Book m1 9 10 1", "Move m1 10 11",
            "Move m1 11 12", "Move m1 9 10", "Sched r1",
        ]),
        ("A failed move does not free the old slot", [
            "New", "Room r1 4", "Book m1 9 10 1", "Move m1 9 9",
            "Avail 9 10 1", "Sched r1", "Book m2 9 10 1", "Sched r1",
        ]),
        ("Negative and zero hours are ordinary times", [
            "New", "Room r1 4", "Book m1 -5 -3 1", "Book m2 -3 0 1",
            "Book m3 0 2 1", "Sched r1", "Avail -5 0 1",
        ]),
        ("Every room busy then freed one at a time", [
            "New", "Room ra 4", "Room rb 4", "Book m1 9 10 1",
            "Book m2 9 10 1", "Book m3 9 10 1", "Cancel m1",
            "Avail 9 10 1", "Book m3 9 10 1", "Sched ra", "Sched rb",
        ]),
        ("A long meeting blocks a whole morning", [
            "New", "Room r1 4", "Book long 8 18 1", "Book a 9 10 1",
            "Book b 17 19 1", "Book c 18 19 1", "Sched r1",
        ]),
    ]


def fuzz(rng, count):
    made = []
    rooms = ["ra", "rb", "rc"]
    for index in range(count):
        lines = ["New"]
        for room in rooms:
            lines.append("Room %s %d" % (room, rng.choice([1, 2, 4, 8])))
        live = []
        used = 0
        for _step in range(rng.randint(14, 26)):
            roll = rng.random()
            start = rng.randint(8, 16)
            end = start + rng.choice([0, 1, 1, 2, 3])
            if roll < 0.40:
                meeting = "m%d" % used
                used += 1
                lines.append("Book %s %d %d %d" % (
                    meeting, start, end, rng.choice([1, 2, 3, 5, 9])))
                live.append(meeting)
            elif roll < 0.55 and live:
                lines.append("Cancel %s" % live.pop(rng.randrange(len(live))))
            elif roll < 0.72 and live:
                lines.append("Move %s %d %d" % (rng.choice(live), start, end))
            elif roll < 0.88:
                lines.append("Avail %d %d %d" % (start, end, rng.choice([1, 2, 5])))
            else:
                lines.append("Sched %s" % rng.choice(rooms))
        for room in rooms:
            lines.append("Sched %s" % room)
        lines.append("Avail 8 18 1")
        made.append(("Random booking run %d" % (index + 1), lines))
    return made


def fuzz_without_moves(rng, count):
    """Part 1 runs: books, cancels and queries, never a move."""
    made = []
    rooms = ["ra", "rb", "rc"]
    for index in range(count):
        lines = ["New"]
        for room in rooms:
            lines.append("Room %s %d" % (room, rng.choice([1, 2, 4, 8])))
        live = []
        used = 0
        for _step in range(rng.randint(14, 26)):
            roll = rng.random()
            start = rng.randint(8, 16)
            end = start + rng.choice([0, 1, 1, 2, 3])
            if roll < 0.50:
                meeting = "m%d" % used
                used += 1
                lines.append("Book %s %d %d %d" % (
                    meeting, start, end, rng.choice([1, 2, 3, 5, 9])))
                live.append(meeting)
            elif roll < 0.68 and live:
                lines.append("Cancel %s" % live.pop(rng.randrange(len(live))))
            elif roll < 0.86:
                lines.append("Avail %d %d %d" % (start, end, rng.choice([1, 2, 5])))
            else:
                lines.append("Sched %s" % rng.choice(rooms))
        for room in rooms:
            lines.append("Sched %s" % room)
        lines.append("Avail 8 18 1")
        made.append(("Random booking run without moves %d" % (index + 1), lines))
    return made


def level_of(lines):
    return 2 if any(line.startswith("Move ") for line in lines) else 1


def intern_scenario(lines):
    """Keep lookup ids valid without adding missing-id validation to the task.

    Track which attempted bookings fit so generated cancels and moves name
    active meetings. This model only chooses valid inputs; the judge still
    computes expected answers from the separate reference implementation.
    """
    rooms, meetings, kept = {}, {}, []

    def best(start, end, attendees, ignore=None):
        fits = []
        for room, capacity in rooms.items():
            if capacity < attendees:
                continue
            overlap = any(
                mid != ignore and booking[0] == room
                and start < booking[2] and booking[1] < end
                for mid, booking in meetings.items()
            )
            if not overlap:
                fits.append((capacity, room))
        return min(fits)[1] if fits else None

    for line in lines:
        parts = line.split()
        cmd = parts[0]
        if cmd == "New":
            rooms, meetings = {}, {}
        elif cmd == "Room":
            if parts[1] in rooms or int(parts[2]) <= 0:
                continue
            rooms[parts[1]] = int(parts[2])
        elif cmd == "Book":
            mid, start, end, count = parts[1], *map(int, parts[2:])
            if count <= 0:
                continue
            if mid not in meetings and end > start:
                room = best(start, end, count)
                if room is not None:
                    meetings[mid] = (room, start, end, count)
        elif cmd == "Cancel":
            if parts[1] not in meetings:
                continue
            del meetings[parts[1]]
        elif cmd == "Move":
            mid, start, end = parts[1], *map(int, parts[2:])
            if mid not in meetings:
                continue
            if end > start:
                count = meetings[mid][3]
                room = best(start, end, count, ignore=mid)
                if room is not None:
                    meetings[mid] = (room, start, end, count)
        elif cmd == "Sched" and parts[1] not in rooms:
            continue
        kept.append(line)
    return kept


def cases(rng):
    out = []
    runs = targeted()
    runs += fuzz(rng, 17) + fuzz_without_moves(rng, 5)
    for name, lines in runs:
        lines = intern_scenario(lines)
        out.append({"name": name, "level": level_of(lines), "input": "\n".join(lines)})
    return out
