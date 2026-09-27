import json


class ToolBox:
    """Finds a tool by name and runs it. Always returns a str.

    Every way a tool call can go wrong becomes a message instead of an
    exception, because the model is the one who has to react to it.
    """

    def __init__(self, tools):
        self._tools = {tool.name: tool for tool in tools}

    def call(self, name, args) -> str:
        tool = self._tools.get(name)
        if tool is None:
            return 'error: unknown tool %s' % name
        try:
            return str(tool.run(args))
        except Exception as error:
            return 'error: %s' % error


class Agent:
    """Lets the model call tools until it gives an answer."""

    def __init__(self, model, tools, max_steps=5):
        self._model = model
        self._tools = ToolBox(tools)
        self._max_steps = max_steps

    def run(self, question) -> str:
        messages = [{'role': 'user', 'content': question}]
        for _ in range(self._max_steps):
            try:
                reply = self._model.complete(messages)
            except Exception:
                return 'error: model unavailable'
            messages.append({'role': 'assistant', 'content': reply})
            action = self._parse(reply)
            if action is None:
                result = 'error: invalid reply'
            elif 'answer' in action:
                return str(action['answer'])
            else:
                result = self._tools.call(action['tool'], action.get('args', {}))
            messages.append({'role': 'tool', 'content': result})
        return 'error: step limit'

    @staticmethod
    def _parse(reply):
        """The reply as a dict with an answer or a tool, otherwise None."""
        try:
            action = json.loads(reply)
        except ValueError:
            return None
        if isinstance(action, dict) and ('answer' in action or 'tool' in action):
            return action
        return None
