from ledger.ledger import Ledger
from ledger.statement import render_statement


def main():
    ledger = Ledger()
    ledger.post("salary", 3200)
    ledger.snapshot("month-start")
    ledger.post("rent", -900)
    ledger.post("food", -120)
    ledger.restore("month-start")  # back to how it was before rent and food
    print(render_statement(ledger))


if __name__ == "__main__":
    main()
