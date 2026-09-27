class ToolBox:
    """Finds a tool by name and runs it. Always returns a str."""

    def __init__(self, tools):
        raise NotImplementedError

    def call(self, name, args) -> str:
        raise NotImplementedError


class Agent:
    """Lets the model call tools until it gives an answer."""

    def __init__(self, model, tools, max_steps=5):
        raise NotImplementedError

    def run(self, question) -> str:
        raise NotImplementedError
