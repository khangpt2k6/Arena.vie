DATASET_PATH = '/candidateTest/v3/problem/dataset'


class ExpressionApi:
    """Fetches the dataset once and answers the four parts from it.

    Parse each expression into node objects of your own design before you
    evaluate anything.
    """

    def __init__(self, client):
        raise NotImplementedError

    def part1(self) -> dict:
        """Every expression id starting with 'a', mapped to its value or None."""
        raise NotImplementedError

    def part2(self) -> dict:
        """Every expression id starting with 'b', mapped to its value or None."""
        raise NotImplementedError

    def part3(self) -> dict:
        """Every expression id starting with 'c', mapped to its value or None."""
        raise NotImplementedError

    def part4(self) -> list:
        """The ids of the 3 deepest expressions over all groups."""
        raise NotImplementedError
