from ledger.ledger import Ledger


def render_statement(ledger: Ledger) -> str:
    """One row per entry label, then the balance."""
    rows = [f"  {label}" for label in ledger.entries()] or ["  (no entries)"]
    return "\n".join(["Statement", *rows, f"Balance: {ledger.balance()}"])
