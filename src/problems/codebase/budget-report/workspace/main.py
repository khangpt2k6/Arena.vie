import sys

from budget.parser import parse_csv
from budget.report import render_report

DATA_FILE = "data/march.csv"


def main(argv):
    month = argv[1] if len(argv) > 1 else "2026-03"
    with open(DATA_FILE, encoding="utf-8") as handle:
        transactions = parse_csv(handle.read())
    print(render_report(transactions, month))


if __name__ == "__main__":
    main(sys.argv)
