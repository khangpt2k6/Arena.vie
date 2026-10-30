"""Rules made of other rules: "all" and "any". "Stage 3" in README.md is the spec.

Nothing in rules.py changes for this. A composite is one more ExpenseRule,
and it builds its children through build_rule like the loader does, so any
kind registered now or later can be a child.
"""

from expenses.errors import PolicyError
from expenses.registry import build_rule, register
from expenses.rules import ExpenseRule

MODES = {"all": all, "any": any}


@register("all")
@register("any")
class Composite(ExpenseRule):
    def __init__(self, rule_id: str, message: str, mode: str, children: list[ExpenseRule]):
        super().__init__(rule_id, message)
        self.mode = mode
        self.children = children

    @classmethod
    def from_config(cls, rule_id, entry):
        mode = entry["kind"]
        raw = entry.get("rules")
        if not isinstance(raw, list) or not raw:
            raise PolicyError(rule_id, f'{mode} needs a non-empty "rules" list')
        # Children have no id of their own. Building them under the top level
        # id means a bad child, however deep, is reported against that rule.
        children = [build_rule(rule_id, child) for child in raw]
        for child in children:
            if not isinstance(child, ExpenseRule):
                raise PolicyError(rule_id, f"{mode} can only combine rules about one expense")
        default = f"{mode} of (" + "; ".join(child.message for child in children) + ")"
        return cls(rule_id, entry.get("message", default), mode, children)

    def flags(self, expense, usd_cents):
        return MODES[self.mode](child.flags(expense, usd_cents) for child in self.children)
