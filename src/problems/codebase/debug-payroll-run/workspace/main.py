"""Preview a month's payroll from the files in data/.

    python main.py            September 2026
    python main.py 2026-08    any other month
"""

import json
import sys

from payroll.calculator import run_payroll
from payroll.employees import load
from payroll.register import render


def main(period):
    with open("data/employees.json", encoding="utf-8") as handle:
        employees = load(json.load(handle))
    with open("data/ytd.json", encoding="utf-8") as handle:
        ytd = json.load(handle)
    print("Payroll preview for", period)
    print()
    print(render(run_payroll(employees, period, ytd)))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "2026-09")
