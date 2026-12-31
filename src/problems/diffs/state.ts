import { code } from './types'
import type { DiffPuzzle } from './types'

/** Shared state, caching and concurrency. */
export const state: DiffPuzzle[] = [
  {
    id: 'exchange-rates-once',
    title: 'Download each day of exchange rates once',
    ask: 'The ledger books 40,000 payments a day, one after the other, and `to_usd` downloads the rates of the day again for every one of them. Rates never change once they are out, so one download for each day is enough. New rates come out around noon: before that `to_usd` raises `NotPublished`, after that it works.',
    claim: 'The table of a day is downloaded by the first call that needs it and kept for the ones after. `NotPublished` still goes up to the caller.',
    path: 'finance/rates.py',
    before: code`
      from decimal import Decimal


      class NotPublished(LookupError):
          """The provider has no rates for that day yet."""


      class Rates:
          """Daily exchange rates against the dollar."""

          def __init__(self, fetch):
              self._fetch = fetch

          def _table(self, day):
              rows = self._fetch(day)
              if not rows:
                  raise NotPublished(day)
              return {row["code"]: Decimal(row["rate"]) for row in rows}

          def to_usd(self, amount, code, day):
              """\`amount\` in dollars, at the rate of that day."""
              return (amount * self._table(day)[code]).quantize(Decimal("0.01"))
    `,
    after: code`
      from decimal import Decimal
      from functools import cache


      class NotPublished(LookupError):
          """The provider has no rates for that day yet."""


      class Rates:
          """Daily exchange rates against the dollar."""

          def __init__(self, fetch):
              self._fetch = fetch
              self._table = cache(self._download)

          def _download(self, day):
              rows = self._fetch(day)
              if not rows:
                  raise NotPublished(day)
              return {row["code"]: Decimal(row["rate"]) for row in rows}

          def to_usd(self, amount, code, day):
              """\`amount\` in dollars, at the rate of that day."""
              return (amount * self._table(day)[code]).quantize(Decimal("0.01"))
    `,
    tests: {
      path: 'tests/test_rates.py',
      text: code`
        from decimal import Decimal

        import pytest

        from finance.rates import NotPublished, Rates


        class Provider:
            """Remembers which days it was asked for."""

            def __init__(self, days):
                self.days = days
                self.asked = []

            def __call__(self, day):
                self.asked.append(day)
                return self.days.get(day, [])


        def test_a_day_is_downloaded_once():
            provider = Provider({"2026-03-02": [{"code": "EUR", "rate": "1.10"}]})
            rates = Rates(provider)
            assert rates.to_usd(Decimal(20), "EUR", "2026-03-02") == Decimal("22.00")
            assert rates.to_usd(Decimal(50), "EUR", "2026-03-02") == Decimal("55.00")
            assert provider.asked == ["2026-03-02"]


        def test_a_day_that_is_not_out_yet():
            with pytest.raises(NotPublished):
                Rates(Provider({})).to_usd(Decimal(20), "EUR", "2026-03-03")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from decimal import Decimal
        from finance.rates import NotPublished, Rates

        answers = [[], [{"code": "EUR", "rate": "1.10"}]]
        rates = Rates(lambda day: answers.pop(0))
        try:
            rates.to_usd(Decimal(20), "EUR", "2026-03-02")
        except NotPublished:
            pass  # it is still morning
      `,
      call: 'str(rates.to_usd(Decimal(20), "EUR", "2026-03-02"))',
      want: "'22.00'",
      got: "'22.00'",
    },
    why: '`functools.cache` keeps what a function returns. When it raises, nothing is kept, so a call before noon leaves no trace and the next one downloads again. Had `_download` returned an empty table instead of raising, that would have stuck until a restart.',
    theme: 'caching',
    rating: 1300,
  },
  {
    id: 'latency-percentiles',
    title: 'Sort the latency readings once per summary',
    ask: 'The status page asks for `summary` every second, and each call sorts the same 5,000 readings three times. Sort them once per call. The page has to show the same numbers as before.',
    claim: 'Added `percentiles`, which sorts once and reads all three from that. The way a percentile is picked is unchanged.',
    path: 'telemetry/summary.py',
    before: code`
      import math


      def percentile(readings, percent):
          """The smallest reading that \`percent\` of them do not exceed."""
          ordered = sorted(readings)
          return ordered[math.ceil(len(ordered) * percent / 100) - 1]


      def summary(window):
          """What the status page shows for one service."""
          readings = window.readings
          if not readings:
              return {"latest": None, "p50": None, "p95": None, "p99": None}
          return {
              "latest": readings[-1],
              "p50": percentile(readings, 50),
              "p95": percentile(readings, 95),
              "p99": percentile(readings, 99),
          }
    `,
    after: code`
      import math


      def percentiles(readings):
          """p50, p95 and p99: the smallest reading that so many percent do not exceed."""
          readings.sort()
          count = len(readings)
          return {f"p{share}": readings[math.ceil(count * share / 100) - 1] for share in (50, 95, 99)}


      def summary(window):
          """What the status page shows for one service."""
          readings = window.readings
          if not readings:
              return {"latest": None, "p50": None, "p95": None, "p99": None}
          return {"latest": readings[-1], **percentiles(readings)}
    `,
    context: {
      path: 'telemetry/window.py',
      text: code`
        class Window:
            """The last \`size\` response times of one service, oldest first."""

            def __init__(self, size):
                self.size = size
                self.readings = []

            def add(self, milliseconds):
                self.readings.append(milliseconds)
                if len(self.readings) > self.size:
                    self.readings.pop(0)
      `,
    },
    tests: {
      path: 'tests/test_summary.py',
      text: code`
        from telemetry.summary import summary
        from telemetry.window import Window


        def window_of(*readings):
            window = Window(size=100)
            for milliseconds in readings:
                window.add(milliseconds)
            return window


        def test_latest_and_percentiles():
            window = window_of(*range(100, 0, -1))
            assert summary(window) == {"latest": 1, "p50": 50, "p95": 95, "p99": 99}


        def test_no_readings_yet():
            assert summary(window_of())["p95"] is None
      `,
    },
    verdict: 'reject',
    culprit: 'readings.sort()',
    also: ['return {"latest": readings[-1], **percentiles(readings)}', 'readings = window.readings'],
    proof: {
      setup: code`
        from telemetry.summary import summary
        from telemetry.window import Window

        window = Window(size=100)
        for milliseconds in (120, 480, 95):
            window.add(milliseconds)
        summary(window)
      `,
      call: 'summary(window)["latest"]',
      want: '95',
      got: '480',
    },
    fix: [{ find: 'readings.sort()', put: 'readings = sorted(readings)' }],
    why: '`window.readings` is the live list of the window, and `sort()` reorders it for good. Ask again before a new reading comes in, and `latest` is the slowest one. From then on a full window also drops its fastest reading instead of its oldest, so the percentiles creep up.',
    theme: 'state',
    rating: 1250,
  },
  {
    id: 'card-timeout-retries',
    title: 'Try again when the card gateway times out',
    ask: 'About one charge in 200 ends in a `GatewayTimeout`. Try up to three times before you let the timeout through. Nobody may pay the same invoice twice.',
    claim: '`collect` makes up to three tries and raises the timeout of the last one. The receipt is saved on the invoice as soon as a try works.',
    path: 'billing/collect.py',
    before: code`
      from dataclasses import dataclass


      @dataclass
      class Invoice:
          id: str
          customer: str
          cents: int
          receipt: str | None = None


      def collect(gateway, invoice):
          """Charge one invoice and keep the receipt."""
          invoice.receipt = gateway.charge(invoice.customer, invoice.cents, key=invoice.id)
          return invoice.receipt
    `,
    after: code`
      from dataclasses import dataclass

      from billing.gateway import GatewayTimeout

      TRIES = 3


      @dataclass
      class Invoice:
          id: str
          customer: str
          cents: int
          receipt: str | None = None


      def collect(gateway, invoice):
          """Charge one invoice and keep the receipt. Raises the last timeout."""
          for attempt in range(1, TRIES + 1):
              key = f"{invoice.id}-{attempt}"
              try:
                  invoice.receipt = gateway.charge(invoice.customer, invoice.cents, key=key)
                  return invoice.receipt
              except GatewayTimeout:
                  if attempt == TRIES:
                      raise
    `,
    context: {
      path: 'billing/gateway.py',
      text: code`
        class GatewayTimeout(Exception):
            """No answer in time. The charge may or may not have gone through."""


        class Gateway:
            """The card processor."""

            def __init__(self, http):
                self._http = http

            def charge(self, customer, cents, key):
                """Charge a card and return the receipt.

                A key that already went through gets its first receipt back
                and the card is left alone.
                """
                return self._http.post("/charges", customer=customer, cents=cents, key=key)
      `,
    },
    tests: {
      path: 'tests/test_collect.py',
      text: code`
        import pytest

        from billing.collect import Invoice, collect
        from billing.gateway import GatewayTimeout


        class SlowGateway:
            """Times out a few times, then answers."""

            def __init__(self, timeouts):
                self.timeouts = timeouts
                self.calls = 0

            def charge(self, customer, cents, key):
                self.calls += 1
                if self.calls <= self.timeouts:
                    raise GatewayTimeout
                return "rcpt_81"


        def test_the_third_try_works():
            invoice = Invoice("inv_7", "cus_1", 4000)
            assert collect(SlowGateway(timeouts=2), invoice) == "rcpt_81"
            assert invoice.receipt == "rcpt_81"


        def test_gives_up_after_three_tries():
            gateway = SlowGateway(timeouts=9)
            with pytest.raises(GatewayTimeout):
                collect(gateway, Invoice("inv_7", "cus_1", 4000))
            assert gateway.calls == 3
      `,
    },
    verdict: 'reject',
    culprit: 'key = f"{invoice.id}-{attempt}"',
    also: ['invoice.receipt = gateway.charge('],
    proof: {
      setup: code`
        from billing.collect import Invoice, collect
        from billing.gateway import GatewayTimeout

        class Gateway:
            """The first charge goes through, but the answer comes too late."""

            def __init__(self):
                self.charged = {}

            def charge(self, customer, cents, key):
                late = not self.charged
                self.charged.setdefault(key, cents)
                if late:
                    raise GatewayTimeout
                return "receipt for " + key

        gateway = Gateway()
        collect(gateway, Invoice("inv_7", "cus_1", 4000))
      `,
      call: 'sum(gateway.charged.values())',
      want: '4000',
      got: '8000',
    },
    fix: [{ find: 'key = f"{invoice.id}-{attempt}"', put: 'key = invoice.id' }],
    why: 'A timeout does not mean the charge failed, and the key is how the gateway knows a repeat. With a new key for every try, a charge that went through but answered late is made again. The customer pays $40 twice for one invoice.',
    theme: 'concurrency',
    rating: 1300,
  },
  {
    id: 'carrier-quote-cache',
    title: 'Give the carrier quote cache a size limit',
    ask: 'The quote cache never shrinks and holds 400,000 routes by now. Keep the 1,000 used most recently. Carriers change their prices all day, so a quote is good for ten minutes after we got it.',
    claim: 'The cache keeps `size` routes. Using a route moves it to the back, so the one at the front was used longest ago and is the one to go when the cache is full.',
    path: 'shipping/quotes.py',
    before: code`
      class QuoteCache:
          """Carrier prices by route, so checkout does not wait for the carrier."""

          def __init__(self, ask_carrier, clock, ttl=600):
              self._ask_carrier = ask_carrier
              self._clock = clock
              self._ttl = ttl
              self._quotes = {}

          def price(self, route):
              """Cents for one parcel on this route."""
              now = self._clock()
              if route in self._quotes:
                  cents, saved = self._quotes[route]
                  if now - saved < self._ttl:
                      return cents
              fresh = self._ask_carrier(route)
              self._quotes[route] = (fresh, now)
              return fresh
    `,
    after: code`
      from collections import OrderedDict


      class QuoteCache:
          """Carrier prices by route, so checkout does not wait for the carrier."""

          def __init__(self, ask_carrier, clock, ttl=600, size=1000):
              self._ask_carrier = ask_carrier
              self._clock = clock
              self._ttl = ttl
              self._size = size
              self._quotes = OrderedDict()

          def price(self, route):
              """Cents for one parcel on this route."""
              now = self._clock()
              if route in self._quotes:
                  cents, saved = self._quotes.pop(route)
                  if now - saved < self._ttl:
                      self._quotes[route] = (cents, now)
                      return cents
              fresh = self._ask_carrier(route)
              self._quotes[route] = (fresh, now)
              if len(self._quotes) > self._size:
                  self._quotes.popitem(last=False)
              return fresh
    `,
    tests: {
      path: 'tests/test_quotes.py',
      text: code`
        from shipping.quotes import QuoteCache


        class Carrier:
            """Remembers which routes it was asked about."""

            def __init__(self):
                self.asked = []

            def __call__(self, route):
                self.asked.append(route)
                return 900


        def test_a_quote_lasts_ten_minutes():
            carrier, now = Carrier(), [0]
            quotes = QuoteCache(carrier, clock=lambda: now[0])
            quotes.price("HAN-SGN")
            now[0] = 600
            quotes.price("HAN-SGN")
            assert carrier.asked == ["HAN-SGN", "HAN-SGN"]


        def test_the_route_used_longest_ago_goes_first():
            carrier = Carrier()
            quotes = QuoteCache(carrier, clock=lambda: 0, size=2)
            for route in ("HAN-SGN", "HAN-DAD", "HAN-SGN", "HAN-HUI", "HAN-SGN"):
                quotes.price(route)
            assert carrier.asked == ["HAN-SGN", "HAN-DAD", "HAN-HUI"]
      `,
    },
    verdict: 'reject',
    culprit: 'self._quotes[route] = (cents, now)',
    proof: {
      setup: code`
        from shipping.quotes import QuoteCache

        now, carrier_price = 0, 900
        quotes = QuoteCache(lambda route: carrier_price, clock=lambda: now)
        quotes.price("HAN-SGN")
        now, carrier_price = 400, 1200
        quotes.price("HAN-SGN")
        now = 800
      `,
      call: 'quotes.price("HAN-SGN")',
      want: '1200',
      got: '900',
    },
    fix: [{ find: '(cents, now)', put: '(cents, saved)' }],
    why: 'On a hit the old price is stored again with the time of the hit, so its ten minutes start over. A route that somebody looks up every few minutes keeps its first price all day. The busiest routes are the ones sold at the wrong price.',
    theme: 'caching',
    rating: 1350,
  },
  {
    id: 'transcode-slots',
    title: 'Limit how many videos a team transcodes at once',
    ask: 'One team queued 60 videos and nobody else got a turn. A team may run as many jobs at once as its plan has slots, and the next one raises `Busy`. A slot is free again when its job ends, also when it fails. All of this runs in one asyncio process.',
    claim: '`run` looks up the slots of the plan, counts the running jobs of each team and raises `Busy` when they are all taken. The count goes back down when a job ends or fails.',
    path: 'media/transcode.py',
    before: code`
      class Transcoder:
          """Runs video jobs on this server."""

          def __init__(self, plans):
              self._plans = plans

          async def run(self, team, job):
              """The result of \`job\`."""
              return await job()
    `,
    after: code`
      from collections import Counter


      class Busy(Exception):
          """The team already uses every slot of its plan."""


      class Transcoder:
          """Runs video jobs on this server."""

          def __init__(self, plans):
              self._plans = plans
              self._running = Counter()

          async def run(self, team, job):
              """The result of \`job\`. Raises Busy when the team has no slot left."""
              slots = await self._plans.slots(team)
              if self._running[team] >= slots:
                  raise Busy(team)
              self._running[team] += 1
              try:
                  return await job()
              finally:
                  self._running[team] -= 1
    `,
    tests: {
      path: 'tests/test_transcode.py',
      text: code`
        import pytest

        from media.transcode import Busy, Transcoder


        class Plans:
            async def slots(self, team):
                return 1


        def run(coroutine):
            """Run a coroutine that never has to wait."""
            try:
                coroutine.send(None)
            except StopIteration as done:
                return done.value


        def test_a_job_beyond_the_plan_is_refused():
            transcoder = Transcoder(Plans())

            async def job():
                return await transcoder.run("acme", job)

            with pytest.raises(Busy):
                run(transcoder.run("acme", job))


        def test_a_failed_job_gives_its_slot_back():
            transcoder = Transcoder(Plans())

            async def broken():
                raise OSError("disk full")

            async def works():
                return "clip.mp4"

            with pytest.raises(OSError):
                run(transcoder.run("acme", broken))
            assert run(transcoder.run("acme", works)) == "clip.mp4"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        import types
        from media.transcode import Busy, Transcoder

        @types.coroutine
        def pause():
            yield

        class Plans:
            async def slots(self, team):
                await pause()
                return 1

        async def job():
            await pause()

        def step(coroutine):
            try:
                coroutine.send(None)
                return "running"
            except Busy:
                return "busy"

        transcoder = Transcoder(Plans())
        first = transcoder.run("acme", job)
        second = transcoder.run("acme", job)
        step(first)
        step(second)  # now both wait for the answer about the plan
      `,
      call: '[step(first), step(second)]',
      want: "['running', 'busy']",
      got: "['running', 'busy']",
    },
    why: 'The `await` makes this look like a race, but it comes before the check. Between the `if` and the `+= 1` there is no `await`, and in asyncio nothing else gets to run there. Two jobs that hear about the plan at the same moment still take their slots one after the other.',
    theme: 'concurrency',
    rating: 1700,
  },
  {
    id: 'warehouse-transfer',
    title: 'Move a whole order between warehouses',
    ask: 'Add `transfer`, which moves an order of several products from one warehouse to another. When the source is short of any of them, raise `NotEnough` and move nothing.',
    claim: 'Added `transfer`. Each product is checked against what the source holds, and the error names the warehouse, the product and both counts.',
    path: 'warehouse/stock.py',
    before: code`
      class NotEnough(Exception):
          """A warehouse was asked for more than it holds."""


      def on_hand(stock, place, sku):
          """Units of one product in one warehouse."""
          return stock[place].get(sku, 0)


      def receive(stock, place, sku, count):
          """Put a delivery on the shelf."""
          stock[place][sku] = on_hand(stock, place, sku) + count
    `,
    after: code`
      class NotEnough(Exception):
          """A warehouse was asked for more than it holds."""


      def on_hand(stock, place, sku):
          """Units of one product in one warehouse."""
          return stock[place].get(sku, 0)


      def receive(stock, place, sku, count):
          """Put a delivery on the shelf."""
          stock[place][sku] = on_hand(stock, place, sku) + count


      def transfer(stock, source, target, order):
          """Move an order, given as {sku: count}, from one warehouse to another."""
          for sku, count in order.items():
              held = on_hand(stock, source, sku)
              if held < count:
                  raise NotEnough(f"{source} holds {held} of {sku}, not {count}")
              stock[source][sku] = held - count
              receive(stock, target, sku, count)
    `,
    tests: {
      path: 'tests/test_stock.py',
      text: code`
        import pytest

        from warehouse.stock import NotEnough, transfer


        def test_moves_every_product():
            stock = {"Hanoi": {"lamp": 5, "desk": 2}, "Hue": {"lamp": 1}}
            transfer(stock, "Hanoi", "Hue", {"lamp": 3, "desk": 2})
            assert stock == {"Hanoi": {"lamp": 2, "desk": 0}, "Hue": {"lamp": 4, "desk": 2}}


        def test_refuses_more_than_there_is():
            stock = {"Hanoi": {"lamp": 2}, "Hue": {}}
            with pytest.raises(NotEnough):
                transfer(stock, "Hanoi", "Hue", {"lamp": 3})
            assert stock == {"Hanoi": {"lamp": 2}, "Hue": {}}
      `,
    },
    verdict: 'reject',
    culprit: 'stock[source][sku] = held - count',
    also: [
      'for sku, count in order.items():',
      'if held < count:',
      'raise NotEnough(',
      'receive(stock, target, sku, count)',
    ],
    proof: {
      setup: code`
        from warehouse.stock import NotEnough, transfer

        stock = {"Hanoi": {"lamp": 5}, "Hue": {}}
        try:
            transfer(stock, "Hanoi", "Hue", {"lamp": 3, "desk": 1})
        except NotEnough:
            pass
      `,
      call: 'stock["Hanoi"]["lamp"]',
      want: '5',
      got: '2',
    },
    fix: [
      {
        find: '        stock[source][sku] = held - count',
        put: '    for sku, count in order.items():\n        stock[source][sku] = on_hand(stock, source, sku) - count',
      },
    ],
    why: 'Each product moves before the next one is checked. An order for 3 lamps and a desk moves the lamps, finds no desk and raises, so the caller hears that nothing moved while the lamps are booked in the wrong warehouse. The refused order in the tests has only one product.',
    theme: 'state',
    rating: 1000,
  },
  {
    id: 'wiki-on-two-servers',
    title: 'Show wiki edits made on the other server',
    ask: 'We run two servers now. An edit made on one stays hidden on the other, because only the server that saves a page clears its copy. An edit made anywhere has to show on the next view. Loading a page is cheap, rendering one is not.',
    claim: 'The cache keeps the version next to the HTML and renders again when the stored page has another one. `edit` only saves now.',
    path: 'wiki/views.py',
    before: code`
      class PageViews:
          """Wiki pages as HTML, rendered once and then kept."""

          def __init__(self, store, render):
              self._store = store
              self._render = render
              self._html = {}

          def show(self, page_id):
              if page_id not in self._html:
                  self._html[page_id] = self._render(self._store.load(page_id).text)
              return self._html[page_id]

          def edit(self, page_id, text):
              self._store.save(page_id, text)
              self._html.pop(page_id, None)
    `,
    after: code`
      class PageViews:
          """Wiki pages as HTML, rendered once per version and then kept."""

          def __init__(self, store, render):
              self._store = store
              self._render = render
              self._html = {}

          def show(self, page_id):
              page = self._store.load(page_id)
              version, html = self._html.get(page_id, (None, ""))
              if version != page.version:
                  html = self._render(page.text)
                  self._html[page_id] = (page.version, html)
              return html

          def edit(self, page_id, text):
              self._store.save(page_id, text)
    `,
    context: {
      path: 'wiki/store.py',
      text: code`
        from typing import NamedTuple


        class Page(NamedTuple):
            version: int
            text: str


        class PageStore:
            """Every page with its history. Both servers use the same one."""

            def __init__(self):
                self._history = {}

            def load(self, page_id):
                """The newest version of a page."""
                return self._history[page_id][-1]

            def save(self, page_id, text):
                """Add a version. The first one is number 1."""
                history = self._history.setdefault(page_id, [])
                history.append(Page(len(history) + 1, text))

            def restore(self, page_id, version):
                """Bring back an old text, saved as a new version."""
                self.save(page_id, self._history[page_id][version - 1].text)
      `,
    },
    tests: {
      path: 'tests/test_views.py',
      text: code`
        from wiki.store import PageStore
        from wiki.views import PageViews


        class Renderer:
            """Counts how often it has to work."""

            def __init__(self):
                self.count = 0

            def __call__(self, text):
                self.count += 1
                return f"<p>{text}</p>"


        def test_a_page_is_rendered_once():
            store, render = PageStore(), Renderer()
            store.save("home", "Welcome")
            views = PageViews(store, render)
            assert [views.show("home"), views.show("home")] == ["<p>Welcome</p>"] * 2
            assert render.count == 1


        def test_an_edit_on_the_other_server():
            store = PageStore()
            here, there = PageViews(store, Renderer()), PageViews(store, Renderer())
            here.edit("home", "Welcome")
            there.show("home")
            here.edit("home", "Closed today")
            assert there.show("home") == "<p>Closed today</p>"
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from wiki.store import PageStore
        from wiki.views import PageViews

        views = PageViews(PageStore(), render=str.upper)
        views.edit("home", "Welcome")
        views.show("home")
        views.edit("home", "Closed today")
      `,
      call: 'views.show("home")',
      want: "'CLOSED TODAY'",
      got: "'CLOSED TODAY'",
    },
    why: '`edit` used to clear the page, and that line is gone. It had nothing left to do: every save gives the page a new version number, also when an old text is restored, so `show` sees that its copy is out of date on whichever server the edit was made. There is still one copy per page, so the cache does not grow.',
    theme: 'caching',
    rating: 1400,
  },
  {
    id: 'upload-progress',
    title: 'Show how much of an upload is done',
    ask: 'Show a progress bar for uploads. `stored` is the number of bytes saved so far, `percent` drives the bar, and `complete` turns true once the whole file is in. The browser sends four parts at the same time.',
    claim: '`stored` grows by the size the store reports for each part, so a part that fails is not counted. `percent` and `complete` are worked out from it.',
    path: 'uploads/progress.py',
    before: code`
      class Upload:
          """One file that arrives in parts."""

          def __init__(self, store, size):
              self._store = store
              self.size = size

          async def receive(self, number, data):
              """Save one part."""
              await self._store.put(number, data)
    `,
    after: code`
      class Upload:
          """One file that arrives in parts."""

          def __init__(self, store, size):
              self._store = store
              self.size = size
              self.stored = 0

          @property
          def percent(self):
              """How far along the upload is, in whole percent."""
              return 100 * self.stored // self.size if self.size else 100

          @property
          def complete(self):
              return self.stored == self.size

          async def receive(self, number, data):
              """Save one part and count its bytes."""
              self.stored += await self._store.put(number, data)
    `,
    context: {
      path: 'uploads/store.py',
      text: code`
        class PartExists(Exception):
            """This part is already saved."""


        class PartStore:
            """Keeps the parts of one upload in the bucket."""

            def __init__(self, bucket):
                self._bucket = bucket

            async def put(self, number, data):
                """Save one part and return its size in bytes.

                Raises PartExists for a number that was saved before.
                """
                created = await self._bucket.create(f"part-{number}", data)
                if not created:
                    raise PartExists(number)
                return len(data)
      `,
    },
    tests: {
      path: 'tests/test_progress.py',
      text: code`
        import pytest

        from uploads.progress import Upload


        class Store:
            """Takes any part up to a limit."""

            def __init__(self, limit=100):
                self.limit = limit

            async def put(self, number, data):
                if len(data) > self.limit:
                    raise OSError("part is too big")
                return len(data)


        def run(coroutine):
            """Run a coroutine that never has to wait."""
            with pytest.raises(StopIteration):
                coroutine.send(None)


        def test_progress_after_each_part():
            upload = Upload(Store(), size=10)
            run(upload.receive(1, b"sixsix"))
            assert (upload.stored, upload.percent, upload.complete) == (6, 60, False)
            run(upload.receive(2, b"four"))
            assert (upload.stored, upload.percent, upload.complete) == (10, 100, True)


        def test_a_failed_part_is_not_counted():
            upload = Upload(Store(limit=4), size=10)
            with pytest.raises(OSError):
                upload.receive(1, b"sixsix").send(None)
            assert upload.stored == 0
      `,
    },
    verdict: 'reject',
    culprit: 'self.stored += await self._store.put(number, data)',
    proof: {
      setup: code`
        import types
        from uploads.progress import Upload

        @types.coroutine
        def pause():
            yield

        class Store:
            async def put(self, number, data):
                await pause()  # the bucket takes a moment
                return len(data)

        def step(coroutine):
            try:
                coroutine.send(None)
            except StopIteration:
                pass

        upload = Upload(Store(), size=8)
        first = upload.receive(1, b"half")
        second = upload.receive(2, b"half")
        for part in (first, second, first, second):
            step(part)
      `,
      call: '(upload.stored, upload.complete)',
      want: '(8, True)',
      got: '(4, False)',
    },
    fix: [
      {
        find: 'self.stored += await self._store.put(number, data)',
        put: 'saved = await self._store.put(number, data)\n        self.stored += saved',
      },
    ],
    why: 'Python reads `self.stored` first, then waits for the store, then adds to the number it read. Two parts that overlap both start from the same number, and the bytes of one are lost. The bar stops short of 100 and `complete` never turns true.',
    theme: 'concurrency',
    rating: 1850,
  },
  {
    id: 'payroll-run-lock',
    title: 'Allow one payroll run per month at a time',
    ask: 'Two managers pressed Run payroll at the same moment and 40 people were paid twice. While a run for a month is going, every other press for that month gets `Held`. A run that fails must not leave the month locked.',
    claim: '`run_month` takes a lock named after the month and frees it in a `finally`, so a run that fails does not block the next one. `Held` goes straight to the caller.',
    path: 'payroll/run.py',
    before: code`
      def run_month(month, staff, ledger, pay):
          """Pay everybody who is not in the ledger yet. Returns who was paid."""
          paid = []
          for person in staff:
              if (person, month) in ledger:
                  continue
              pay(person, month)
              ledger.add((person, month))
              paid.append(person)
          return paid
    `,
    after: code`
      def run_month(month, staff, ledger, pay, locks):
          """Pay everybody who is not in the ledger yet. Returns who was paid.

          Raises Held while another run for the same month is going.
          """
          lock = f"payroll-{month}"
          paid = []
          try:
              locks.acquire(lock)
              for person in staff:
                  if (person, month) in ledger:
                      continue
                  pay(person, month)
                  ledger.add((person, month))
                  paid.append(person)
          finally:
              locks.release(lock)
          return paid
    `,
    context: {
      path: 'payroll/locks.py',
      text: code`
        class Held(Exception):
            """Somebody else has this lock."""


        class LockTable:
            """Named locks that all web workers share."""

            def __init__(self):
                self._taken = set()

            def acquire(self, name):
                """Take a lock. Raises Held right away when it is taken."""
                if name in self._taken:
                    raise Held(name)
                self._taken.add(name)

            def release(self, name):
                """Free a lock. A free one stays free."""
                self._taken.discard(name)
      `,
    },
    tests: {
      path: 'tests/test_run.py',
      text: code`
        import pytest

        from payroll.locks import Held, LockTable
        from payroll.run import run_month


        def pay(person, month):
            """The bank takes the transfer."""


        def test_a_second_run_is_refused():
            locks = LockTable()
            locks.acquire("payroll-2026-03")
            with pytest.raises(Held):
                run_month("2026-03", ["Ana"], set(), pay, locks)


        def test_a_failed_run_frees_the_month():
            def bank_is_down(person, month):
                raise ConnectionError("no answer")

            locks, ledger = LockTable(), set()
            with pytest.raises(ConnectionError):
                run_month("2026-03", ["Ana"], ledger, bank_is_down, locks)
            assert run_month("2026-03", ["Ana"], ledger, pay, locks) == ["Ana"]
      `,
    },
    verdict: 'reject',
    culprit: 'locks.acquire(lock)',
    also: ['try:', 'finally:', 'locks.release(lock)'],
    proof: {
      setup: code`
        from payroll.locks import Held, LockTable
        from payroll.run import run_month

        locks, ledger, paid = LockTable(), set(), []
        presses = ["second", "third"]  # both come while Ana is being paid

        def pay(person, month):
            paid.append(person)
            while presses:
                presses.pop()
                try:
                    run_month(month, ["Ana"], ledger, pay, locks)
                except Held:
                    pass

        run_month("2026-03", ["Ana"], ledger, pay, locks)
      `,
      call: 'paid',
      want: "['Ana']",
      got: "['Ana', 'Ana']",
    },
    fix: [
      {
        find: '    try:\n        locks.acquire(lock)\n',
        put: '    locks.acquire(lock)\n    try:\n',
      },
    ],
    why: 'When `acquire` raises `Held` inside the `try`, the `finally` still runs and frees the lock of the run that is going. The second press is refused, but the third one gets in and pays people again. Take the lock before the `try`, so that only its owner gives it back.',
    theme: 'concurrency',
    rating: 1550,
  },
  {
    id: 'urgent-message-channels',
    title: 'Send urgent messages by SMS and phone too',
    ask: 'Urgent messages also go out by SMS, and by phone as well when the user is on call. Everything else stays on the usual channels.',
    claim: 'Added `channels_for`, which starts from the usual channels and adds SMS and phone for urgent messages. `send` goes through that list in order.',
    path: 'notify/send.py',
    before: code`
      from notify.defaults import CHANNELS


      def send(message, user, senders):
          """Send one message and return the channels it went out on.

          \`senders\` has a function each for email, in_app, sms and phone.
          """
          for name in CHANNELS:
              senders[name](user, message)
          return CHANNELS
    `,
    after: code`
      from notify.defaults import CHANNELS


      def channels_for(message, user):
          """The channels for one message, in the order they are used."""
          channels = CHANNELS
          if message.urgent:
              channels += ("sms",)
              if user.on_call:
                  channels += ("phone",)
          return channels


      def send(message, user, senders):
          """Send one message and return the channels it went out on.

          \`senders\` has a function each for email, in_app, sms and phone.
          """
          channels = channels_for(message, user)
          for name in channels:
              senders[name](user, message)
          return channels
    `,
    context: {
      path: 'notify/defaults.py',
      text: code`
        """What every account starts with."""

        CHANNELS = ("email", "in_app")
        LANGUAGE = "en"
        TIME_ZONE = "UTC"
      `,
    },
    tests: {
      path: 'tests/test_send.py',
      text: code`
        from types import SimpleNamespace

        from notify.send import channels_for, send


        def test_an_ordinary_message():
            sent = []
            senders = {
                "email": lambda user, message: sent.append("email"),
                "in_app": lambda user, message: sent.append("in_app"),
            }
            send(SimpleNamespace(urgent=False), SimpleNamespace(on_call=True), senders)
            assert sent == ["email", "in_app"]


        def test_an_urgent_message_to_somebody_on_call():
            urgent, ana = SimpleNamespace(urgent=True), SimpleNamespace(on_call=True)
            assert channels_for(urgent, ana) == ("email", "in_app", "sms", "phone")
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from types import SimpleNamespace
        from notify.send import channels_for

        ana = SimpleNamespace(on_call=True)
        urgent = SimpleNamespace(urgent=True)
        ordinary = SimpleNamespace(urgent=False)
        channels_for(urgent, ana)
      `,
      call: 'channels_for(ordinary, ana)',
      want: "('email', 'in_app')",
      got: "('email', 'in_app')",
    },
    why: '`CHANNELS` is a tuple, and a tuple never changes. `channels += ("sms",)` builds a new one and gives it to the local name, so the defaults stay as they are. Had `CHANNELS` been a list, the same line would send every later message by SMS as well.',
    theme: 'state',
    rating: 1250,
  },
  {
    id: 'csv-export-speed',
    title: 'Make the CSV export faster',
    ask: 'Exporting 200,000 rows takes 40 seconds, most of it spent formatting the same few thousand values again and again. Make it faster. The file has to stay the same down to the last byte.',
    claim: '`export` formats each value once and keeps the text in a dictionary until the report is done. The lines are joined once at the end.',
    path: 'reports/csv_export.py',
    before: code`
      from datetime import date


      def cell(value, date_format):
          """One value as CSV: text, a whole number, a date, a yes/no flag or nothing."""
          if value is None:
              return ""
          if isinstance(value, bool):
              return "yes" if value else "no"
          if isinstance(value, date):
              return value.strftime(date_format)
          text = str(value)
          if any(mark in text for mark in ',"\n'):
              text = '"' + text.replace('"', '""') + '"'
          return text


      def export(header, rows, date_format="%d.%m.%Y"):
          """The whole report, one line per row."""
          report = ",".join(header) + "\n"
          for row in rows:
              report += ",".join(cell(value, date_format) for value in row) + "\n"
          return report
    `,
    after: code`
      from datetime import date


      def cell(value, date_format):
          """One value as CSV: text, a whole number, a date, a yes/no flag or nothing."""
          if value is None:
              return ""
          if isinstance(value, bool):
              return "yes" if value else "no"
          if isinstance(value, date):
              return value.strftime(date_format)
          text = str(value)
          if any(mark in text for mark in ',"\n'):
              text = '"' + text.replace('"', '""') + '"'
          return text


      def export(header, rows, date_format="%d.%m.%Y"):
          """The whole report, one line per row."""
          seen = {}
          lines = [",".join(header)]
          for row in rows:
              for value in row:
                  if value not in seen:
                      seen[value] = cell(value, date_format)
              lines.append(",".join(seen[value] for value in row))
          return "\n".join(lines) + "\n"
    `,
    tests: {
      path: 'tests/test_csv_export.py',
      text: code`
        from datetime import date

        from reports.csv_export import export


        def test_every_kind_of_value():
            rows = [
                ["Ana", 12, True, date(2026, 3, 2)],
                ["Ben", 7, False, None],
                ["Chi", 12, True, date(2026, 3, 2)],
            ]
            assert export(["Name", "Seats", "Trial", "Ends"], rows).splitlines() == [
                "Name,Seats,Trial,Ends",
                "Ana,12,yes,02.03.2026",
                "Ben,7,no,",
                "Chi,12,yes,02.03.2026",
            ]


        def test_commas_and_quotes():
            assert export(["Note"], [['5" pipe, steel']]) == 'Note\n"5"" pipe, steel"\n'
      `,
    },
    verdict: 'reject',
    culprit: 'if value not in seen:',
    also: ['seen[value] = cell(value, date_format)', 'lines.append(",".join(seen[value] for value in row))'],
    proof: {
      setup: 'from reports.csv_export import export',
      call: 'export(["Seats", "Trial"], [[1, True]])',
      want: "'Seats,Trial\\n1,yes\\n'",
      got: "'Seats,Trial\\n1,1\\n'",
    },
    fix: [
      { find: 'if value not in seen:', put: 'if (type(value), value) not in seen:' },
      { find: 'seen[value] = cell(', put: 'seen[type(value), value] = cell(' },
      { find: 'seen[value] for value in row', put: 'seen[type(value), value] for value in row' },
    ],
    why: 'A dictionary finds its keys by equality, and in Python `1 == True` and `0 == False`. Once a row holds the number 1, every yes after it is written as 1, and when the yes comes first, every 1 is written as yes. With the type in the key they stay apart.',
    theme: 'caching',
    rating: 1700,
  },
]
