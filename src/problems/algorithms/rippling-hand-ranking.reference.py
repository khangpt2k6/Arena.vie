# Every hand type is one HandType in HAND_TYPES, listed strongest first, so a
# new type is one new line and no comparison code changes. A hand's strength
# is one tuple: its type, then its cards read from the last dealt to the
# first. Comparing two hands, or picking the best of many, is comparing
# tuples, and levels 2 and 3 never look at a hand type themselves.

CARDS = "123456789"


def group_sizes(hand: str) -> Tuple[int, ...]:
    """How many cards share each label, largest group first: 33224 is (2, 2, 1)."""
    return tuple(sorted(Counter(hand).values(), reverse=True))


class HandType:
    def __init__(self, name: str, groups: Tuple[int, ...]):
        self.name = name
        self.groups = groups

    def matches(self, groups: Tuple[int, ...]) -> bool:
        return groups == self.groups


HAND_TYPES = [  # strongest first
    HandType("five of a kind", (5,)),
    HandType("four of a kind", (4, 1)),
    HandType("full house", (3, 2)),
    HandType("two pair", (2, 2, 1)),
    HandType("three of a kind", (3, 1, 1)),
    HandType("one pair", (2, 1, 1, 1)),
    HandType("high card", (1, 1, 1, 1, 1)),
]


@lru_cache(maxsize=None)
def strength(hand: str) -> Tuple[int, str]:
    """Bigger is stronger. Digits compare as characters, so no int() is needed."""
    groups = group_sizes(hand)
    for rank, hand_type in enumerate(HAND_TYPES):
        if hand_type.matches(groups):
            return (len(HAND_TYPES) - rank, hand[::-1])
    raise ValueError("no hand type matches " + hand)


def verdict(first: Tuple[int, str], second: Tuple[int, str]) -> str:
    if first > second:
        return "HAND_1"
    return "HAND_2" if second > first else "TIE"


def extremes(partial: str) -> Tuple[str, str]:
    """The strongest and the weakest of every way to fill the missing cards."""
    hands = [partial + "".join(tail) for tail in product(CARDS, repeat=5 - len(partial))]
    return max(hands, key=strength), min(hands, key=strength)


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def compareHands(self, hand1: str, hand2: str) -> str:
        return verdict(strength(hand1), strength(hand2))

    # ---- level 2 ----------------------------------------------------------
    def bestAndWorst(self, partial: str) -> List[str]:
        return list(extremes(partial))

    # ---- level 3 ----------------------------------------------------------
    def comparePartial(self, hand1: str, hand2: str) -> str:
        best1, worst1 = extremes(hand1)
        best2, worst2 = extremes(hand2)
        # Hand 1 always wins only if its weakest filling beats hand 2's strongest.
        if strength(worst1) > strength(best2):
            return "HAND_1"
        if strength(worst2) > strength(best1):
            return "HAND_2"
        # A partial hand has at least nine fillings, and no two tie, so a sure
        # tie needs two complete, identical hands.
        return "TIE" if best1 == worst1 == best2 == worst2 else "UNKNOWN"
