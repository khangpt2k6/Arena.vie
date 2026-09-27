"""Library rules that change more often than the code does."""

# How many days a member may keep a book, by tier.
LOAN_DAYS = {
    "standard": 14,
    "premium": 21,
}

# What one day late costs, in cents, by tier.
LATE_FEE_PER_DAY = {
    "standard": 25,
    "premium": 10,
}

# The most one loan can be charged, in cents.
MAX_LATE_FEE = 1000

# A member who owes more than this cannot borrow, in cents.
MAX_BALANCE = 500
