import { code } from './types'
import type { DiffPuzzle } from './types'

/** The first few anybody sees, one of them on the landing page. */
export const opening: DiffPuzzle[] = [
  {
    id: 'audit-log-pages',
    title: 'Paginate the audit log',
    ask: '`page(items, number, size)` returns page `number`, counting from 1. `has_next` tells the UI whether to show a Next button, so it is true only when at least one more item follows.',
    claim: 'Added `page()` and a small `Page` type. Slicing past the end is safe in Python, so the last page needs no special case.',
    path: 'audit/pages.py',
    before: code`
      from dataclasses import dataclass


      def latest(items, count):
          """The newest entries first."""
          return items[::-1][:count]
    `,
    after: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Page:
          items: list
          has_next: bool


      def page(items, number, size):
          """Page \`number\` of the log, counting from 1."""
          start = (number - 1) * size
          end = start + size
          return Page(items[start:end], has_next=end <= len(items))


      def latest(items, count):
          """The newest entries first."""
          return items[::-1][:count]
    `,
    tests: {
      path: 'tests/test_pages.py',
      text: code`
        from audit.pages import page


        def test_first_page():
            assert page([1, 2, 3, 4, 5], 1, 2).items == [1, 2]
            assert page([1, 2, 3, 4, 5], 1, 2).has_next is True


        def test_last_page_is_short():
            assert page([1, 2, 3, 4, 5], 3, 2).items == [5]
            assert page([1, 2, 3, 4, 5], 3, 2).has_next is False
      `,
    },
    verdict: 'reject',
    culprit: 'has_next=end <= len(items)',
    also: ['end = start + size'],
    proof: {
      setup: 'from audit.pages import page',
      call: 'page([1, 2, 3, 4], 2, 2).has_next',
      want: 'False',
      got: 'True',
    },
    fix: [{ find: 'end <= len(items)', put: 'end < len(items)' }],
    why: 'When the last page is exactly full, `end` equals `len(items)` and `<=` still says there is more. Next then opens an empty page. Both tests use five items, so neither one lands on that edge.',
    theme: 'boundaries',
    rating: 950,
  },
  {
    id: 'settings-snapshot',
    title: 'Stop callers from editing live settings',
    ask: '`Settings.all()` hands out the live dictionary, and a caller changed a value for everybody. `all()` has to return something a caller can edit, nested values included, without touching the store.',
    claim: '`all()` now returns a deep copy. `get()` is unchanged.',
    path: 'config/settings.py',
    before: code`
      class Settings:
          """Values by section: {"mail": {"retries": 3}}."""

          def __init__(self, values):
              self._values = values

          def get(self, section, name):
              return self._values[section][name]

          def all(self):
              return self._values
    `,
    after: code`
      import copy


      class Settings:
          """Values by section: {"mail": {"retries": 3}}."""

          def __init__(self, values):
              self._values = values

          def get(self, section, name):
              return self._values[section][name]

          def all(self):
              """A copy the caller owns. Editing it changes nothing here."""
              return copy.deepcopy(self._values)
    `,
    tests: {
      path: 'tests/test_settings.py',
      text: code`
        from config.settings import Settings


        def test_all_has_every_section():
            settings = Settings({"mail": {"retries": 3}, "ui": {"theme": "dark"}})
            assert settings.all() == {"mail": {"retries": 3}, "ui": {"theme": "dark"}}


        def test_a_new_section_stays_with_the_caller():
            settings = Settings({"mail": {"retries": 3}})
            settings.all()["ui"] = {}
            assert settings.all() == {"mail": {"retries": 3}}
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from config.settings import Settings
        settings = Settings({"mail": {"retries": 3}})
        settings.all()["mail"]["retries"] = 99
      `,
      call: 'settings.get("mail", "retries")',
      want: '3',
      got: '3',
    },
    why: 'The doubt worth having is the nested dictionary, which `dict(self._values)` would still share. `deepcopy` copies every level, so an edit two levels down stays with the caller too.',
    theme: 'state',
    rating: 1100,
  },
  {
    id: 'webhook-retries',
    title: 'Retry failed webhooks',
    ask: 'Deliver a webhook up to three times. When the third try fails as well, the caller has to see the error, because it parks the event for a human.',
    claim: '`deliver` retries up to three times with a growing wait between tries. The sleep is passed in, so the tests run instantly.',
    path: 'hooks/deliver.py',
    before: code`
      def deliver(send, event):
          """Send one event. Raises whatever \`send\` raises."""
          return send(event)
    `,
    after: code`
      import time

      ATTEMPTS = 3


      def deliver(send, event, sleep=time.sleep):
          """Send one event, trying again when the receiver is down."""
          for attempt in range(ATTEMPTS):
              try:
                  return send(event)
              except ConnectionError:
                  if attempt < ATTEMPTS:
                      sleep(2 ** attempt)
                      continue
                  raise
    `,
    tests: {
      path: 'tests/test_deliver.py',
      text: code`
        from hooks.deliver import deliver


        def flaky(failures):
            calls = []

            def send(event):
                calls.append(event)
                if len(calls) <= failures:
                    raise ConnectionError("down")
                return "ok"

            return send, calls


        def test_first_try_works():
            send, calls = flaky(0)
            assert (deliver(send, "e1", sleep=lambda s: None), len(calls)) == ("ok", 1)


        def test_third_try_works():
            send, calls = flaky(2)
            assert (deliver(send, "e1", sleep=lambda s: None), len(calls)) == ("ok", 3)
      `,
    },
    verdict: 'reject',
    culprit: 'if attempt < ATTEMPTS:',
    also: ['raise', 'continue'],
    proof: {
      setup: code`
        from hooks.deliver import deliver

        def down(event):
            raise ConnectionError("down")
      `,
      call: 'deliver(down, "e1", sleep=lambda s: None)',
      want: 'raises ConnectionError',
      got: 'None',
    },
    fix: [{ find: 'if attempt < ATTEMPTS:', put: 'if attempt < ATTEMPTS - 1:' }],
    why: '`attempt` runs 0, 1, 2, so it is always below 3 and the `raise` can never run. After the third failure the loop simply ends and `deliver` returns `None`. The event is lost, and nobody hears about it.',
    theme: 'errors',
    rating: 1350,
  },
]
