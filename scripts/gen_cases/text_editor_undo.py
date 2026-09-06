"""Hidden cases for text-editor-undo.

Commands: New | Type text | Delete n | Move pos | Undo | Redo | Text | Cursor
The Type argument is the rest of the line, so it may contain spaces.
"""

WORDS = ["a", "bc", "def", "hello", "x y", "  ", "12345"]


def targeted():
    return [
        ("Empty document reports itself", [
            "New", "Text", "Cursor", "Undo", "Redo", "Text", "Cursor",
        ]),
        ("Undo with nothing to reverse is a no op", [
            "New", "Undo", "Undo", "Type hi", "Undo", "Undo", "Undo", "Text",
            "Cursor",
        ]),
        ("Redo with nothing to replay is a no op", [
            "New", "Redo", "Type hi", "Redo", "Redo", "Text", "Cursor",
        ]),
        ("Typing the empty string still counts as a change", [
            "New", "Type abc", "Type ", "Text", "Undo", "Text", "Undo",
            "Text", "Cursor",
        ]),
        ("Delete of zero characters", [
            "New", "Type abc", "Delete 0", "Text", "Cursor", "Undo", "Text",
            "Cursor",
        ]),
        ("Delete clamps at the start of the document", [
            "New", "Type abc", "Delete 99", "Text", "Cursor", "Undo", "Text",
            "Cursor",
        ]),
        ("Delete on an empty document", [
            "New", "Delete 5", "Text", "Cursor", "Undo", "Text", "Undo",
            "Text",
        ]),
        ("Delete works backwards from the cursor", [
            "New", "Type abcdef", "Move 3", "Delete 2", "Text", "Cursor",
            "Undo", "Text", "Cursor",
        ]),
        ("Move clamps below zero", [
            "New", "Type abc", "Move -10", "Cursor", "Type X", "Text",
        ]),
        ("Move clamps past the end", [
            "New", "Type abc", "Move 99", "Cursor", "Type X", "Text",
        ]),
        ("Move is not undoable", [
            "New", "Type abc", "Move 0", "Undo", "Text", "Cursor", "Undo",
            "Text",
        ]),
        ("Move does not clear the redo queue", [
            "New", "Type abc", "Undo", "Move 0", "Redo", "Text", "Cursor",
        ]),
        ("A new type clears the redo queue", [
            "New", "Type abc", "Type def", "Undo", "Type X", "Redo", "Text",
            "Cursor",
        ]),
        ("A new delete clears the redo queue", [
            "New", "Type abcdef", "Undo", "Type xyz", "Delete 1", "Redo",
            "Text", "Cursor",
        ]),
        ("Undo restores the cursor as well as the text", [
            "New", "Type hello", "Move 2", "Type ZZ", "Cursor", "Undo",
            "Cursor", "Text",
        ]),
        ("Undo of a delete puts the cursor back", [
            "New", "Type hello", "Move 5", "Delete 3", "Cursor", "Undo",
            "Cursor", "Text",
        ]),
        ("Redo walks the same path forward", [
            "New", "Type one", "Type two", "Type three", "Undo", "Undo",
            "Undo", "Redo", "Redo", "Redo", "Text", "Cursor",
        ]),
        ("Undo all the way then redo all the way", [
            "New", "Type a", "Type b", "Type c", "Undo", "Undo", "Undo",
            "Undo", "Text", "Redo", "Redo", "Redo", "Redo", "Text",
        ]),
        ("Insert in the middle", [
            "New", "Type hello", "Move 2", "Type XY", "Text", "Cursor",
            "Undo", "Text", "Cursor",
        ]),
        ("Insert at the very start", [
            "New", "Type world", "Move 0", "Type hello ", "Text", "Cursor",
            "Undo", "Text",
        ]),
        ("Typing a string with spaces", [
            "New", "Type hello world", "Text", "Cursor", "Undo", "Text",
        ]),
        ("Typing only spaces", [
            "New", "Type    ", "Text", "Cursor", "Delete 2", "Text", "Undo",
            "Text",
        ]),
        ("Delete the whole document", [
            "New", "Type abcdef", "Delete 6", "Text", "Cursor", "Undo",
            "Text", "Cursor",
        ]),
        ("Delete one character at a time", [
            "New", "Type abcd", "Delete 1", "Delete 1", "Delete 1",
            "Delete 1", "Delete 1", "Text", "Undo", "Text", "Undo", "Text",
        ]),
        ("Cursor at the front deletes nothing", [
            "New", "Type abc", "Move 0", "Delete 3", "Text", "Cursor",
            "Undo", "Text", "Cursor",
        ]),
        ("Alternating type and delete", [
            "New", "Type ab", "Delete 1", "Type cd", "Delete 2", "Type ef",
            "Text", "Undo", "Text", "Undo", "Text", "Undo", "Text",
        ]),
        ("Undo once then keep editing", [
            "New", "Type abc", "Type def", "Undo", "Text", "Type ghi",
            "Text", "Undo", "Text", "Redo", "Text",
        ]),
        ("Redo after a partial undo", [
            "New", "Type a", "Type b", "Type c", "Type d", "Undo", "Undo",
            "Redo", "Text", "Cursor", "Undo", "Undo", "Text",
        ]),
        ("Moving between every edit", [
            "New", "Type abcdef", "Move 0", "Type 1", "Move 3", "Type 2",
            "Move 99", "Type 3", "Text", "Undo", "Text", "Undo", "Text",
            "Undo", "Text",
        ]),
        ("Deleting past the start after a move", [
            "New", "Type abcdef", "Move 2", "Delete 10", "Text", "Cursor",
            "Undo", "Text", "Cursor", "Redo", "Text", "Cursor",
        ]),
        ("Undo then redo then undo again", [
            "New", "Type xy", "Undo", "Redo", "Undo", "Redo", "Undo",
            "Text", "Cursor",
        ]),
        ("Two deletes undone in reverse order", [
            "New", "Type abcdefgh", "Delete 2", "Delete 3", "Text", "Undo",
            "Text", "Undo", "Text", "Cursor",
        ]),
        ("Redo queue survives repeated moves", [
            "New", "Type abc", "Undo", "Move 0", "Move 3", "Move 1", "Redo",
            "Text", "Cursor",
        ]),
        ("A delete of zero is still undoable", [
            "New", "Type ab", "Delete 0", "Delete 0", "Undo", "Text",
            "Undo", "Text", "Undo", "Text",
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        lines = ["New"]
        for _step in range(rng.randint(12, 26)):
            roll = rng.random()
            if roll < 0.34:
                lines.append("Type " + rng.choice(WORDS))
            elif roll < 0.52:
                lines.append("Delete %d" % rng.choice([0, 1, 2, 3, 9]))
            elif roll < 0.68:
                lines.append("Move %d" % rng.choice([-5, 0, 1, 2, 4, 40]))
            elif roll < 0.82:
                lines.append("Undo")
            elif roll < 0.92:
                lines.append("Redo")
            else:
                lines.append("Cursor")
        lines.extend(["Text", "Cursor"])
        made.append(("Random editing session %d" % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    for name, lines in fuzz(rng, 16):
        out.append({"name": name, "level": 1, "input": "\n".join(lines)})
    return out
