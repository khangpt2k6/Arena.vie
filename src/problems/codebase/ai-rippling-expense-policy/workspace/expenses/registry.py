"""Which class builds each `kind` of rule in a policy file.

A module that defines a kind registers it with @register("kind"). The policy
loader builds every entry through build_rule, so it never needs to know which
kinds exist.
"""

from expenses.errors import PolicyError

RULE_KINDS: dict[str, type] = {}


def register(kind: str):
    """Class decorator: config entries with this `kind` are built by the class."""

    def add(cls):
        if kind in RULE_KINDS:
            raise ValueError(f"rule kind {kind!r} is registered twice")
        RULE_KINDS[kind] = cls
        return cls

    return add


def build_rule(rule_id: str, entry: dict):
    """The rule for one config entry.

    Anything wrong with the entry comes out as a PolicyError naming `rule_id`,
    whatever the rule's own from_config raised.
    """
    if not isinstance(entry, dict):
        raise PolicyError(rule_id, f"a rule is a JSON object, not {entry!r}")
    kind = entry.get("kind")
    cls = RULE_KINDS.get(kind)
    if cls is None:
        raise PolicyError(rule_id, f"unknown kind {kind!r}")
    try:
        return cls.from_config(rule_id, entry)
    except PolicyError:
        raise
    except KeyError as missing:
        raise PolicyError(rule_id, f"{kind} needs a {missing.args[0]!r} field") from None
    except (AttributeError, TypeError, ValueError, ArithmeticError) as error:
        raise PolicyError(rule_id, f"bad {kind} entry: {error}") from None
