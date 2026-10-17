# A handler is two parts: a transform that turns the message into new text,
# and a sink that decides where that text goes, printed or kept. REMOVE,
# TRUNCATE, UPPERCASE, PREFIX and SUFFIX are transforms, STORE is a sink, and
# a level 3 chain is one more transform built out of the others. The logger
# only talks to the Handler interface, so a new kind is one class and one
# entry in TRANSFORMS.
#
# The store keeps an inverted index from each word to the ids of the stored
# messages holding it. It is built once, when a message is stored, so a
# lookup touches only the ids it returns.
from typing import Callable, Dict, List, Optional


class Transform:
    """Text in, text out. The base class leaves the text as it is."""

    def apply(self, text: str) -> str:
        return text


class Remove(Transform):
    """Every occurrence of a fixed string, in one left to right pass."""

    def __init__(self, target: str):
        self._target = target

    def apply(self, text: str) -> str:
        # Removing "" removes nothing.
        return text.replace(self._target, '') if self._target else text


class Truncate(Transform):
    def __init__(self, limit: int):
        # text[:-3] would cut from the end, so a limit below 0 keeps nothing.
        self._limit = max(0, limit)

    def apply(self, text: str) -> str:
        return text[:self._limit]


class Uppercase(Transform):
    def apply(self, text: str) -> str:
        return text.upper()


class Prefix(Transform):
    def __init__(self, prefix: str):
        self._prefix = prefix

    def apply(self, text: str) -> str:
        return self._prefix + text


class Suffix(Transform):
    def __init__(self, suffix: str):
        self._suffix = suffix

    def apply(self, text: str) -> str:
        return text + self._suffix


class Chain(Transform):
    """Steps in order, each one working on the previous step's output."""

    def __init__(self, steps: List[Transform]):
        self._steps = steps

    def apply(self, text: str) -> str:
        for step in self._steps:
            text = step.apply(text)
        return text


# Kind to transform, built from the handler's configured argument.
TRANSFORMS: Dict[str, Callable[[str], Transform]] = {
    'REMOVE': Remove,
    'TRUNCATE': lambda arg: Truncate(int(arg)),
    'UPPERCASE': lambda arg: Uppercase(),
    'PREFIX': Prefix,
    'SUFFIX': Suffix,
}


class MessageStore:
    """Stored messages in id order, and the words that find them."""

    def __init__(self):
        self._messages: List[str] = []
        self._index: Dict[str, List[int]] = {}  # word -> ids, ascending

    def add(self, text: str) -> None:
        self._messages.append(text)
        message_id = len(self._messages)
        # A set, so a word said twice lists the id once.
        for word in set(text.split()):
            self._index.setdefault(word, []).append(message_id)

    def messages(self) -> List[str]:
        return list(self._messages)

    def ids_with_any(self, keywords: List[str]) -> List[int]:
        found = set()
        for word in set(keywords):
            found.update(self._index.get(word, ()))
        return sorted(found)


class Handler:
    """Gets the original message and returns the line it prints, or None."""

    def __init__(self, transform: Transform):
        self._transform = transform

    def handle(self, message: str) -> Optional[str]:
        raise NotImplementedError


class PrintHandler(Handler):
    def handle(self, message: str) -> Optional[str]:
        return self._transform.apply(message)


class StoreHandler(Handler):
    """Keeps its result and prints nothing."""

    def __init__(self, transform: Transform, store: MessageStore):
        super().__init__(transform)
        self._store = store

    def handle(self, message: str) -> Optional[str]:
        self._store.add(self._transform.apply(message))
        return None


class Logger:

    def __init__(self):
        self._handlers: List[Handler] = []
        self._store = MessageStore()

    # ---- level 1 ----------------------------------------------------------
    def addHandler(self, kind: str, arg: str) -> None:
        self._handlers.append(self._build([kind], [arg]))

    def log(self, message: str) -> List[str]:
        # Every handler gets the original message, never another one's output.
        printed = []
        for handler in self._handlers:
            line = handler.handle(message)
            if line is not None:
                printed.append(line)
        return printed

    def getStored(self) -> List[str]:
        return self._store.messages()

    # ---- level 2 ----------------------------------------------------------
    def search(self, keywords: List[str]) -> List[int]:
        return self._store.ids_with_any(keywords)

    # ---- level 3 ----------------------------------------------------------
    def addChain(self, kinds: List[str], args: List[str]) -> None:
        self._handlers.append(self._build(kinds, args))

    def _build(self, kinds: List[str], args: List[str]) -> Handler:
        """One handler from its steps. STORE only ever comes last."""
        steps = [TRANSFORMS[kind](arg) for kind, arg in zip(kinds, args) if kind != 'STORE']
        if kinds[-1] == 'STORE':
            return StoreHandler(Chain(steps), self._store)
        return PrintHandler(Chain(steps))
