DATASET_PATH = '/candidateTest/v3/problem/dataset'
RESULT_PATH = '/candidateTest/v3/problem/result'


class CallRecord:
    """One call from the dataset. Start is inclusive, end is exclusive."""

    def __init__(self, customer_id, call_id, start, end):
        self.customer_id = customer_id
        self.call_id = call_id
        self.start = start
        self.end = end


class ConcurrencyReport:
    """Fetches the call records once, computes the daily peaks and posts them."""

    def __init__(self, client):
        raise NotImplementedError

    def submit(self) -> int:
        """GET the dataset, POST {"results": [...]}, return the POST status."""
        raise NotImplementedError
