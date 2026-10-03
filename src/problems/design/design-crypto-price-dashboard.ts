import type { Problem } from '../types'
import { defineSystemDesign } from './define'

export const designCryptoPriceDashboard: Problem = defineSystemDesign({
  slug: 'design-crypto-price-dashboard',
  title: 'Design a Crypto Price Dashboard (API and DB)',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['gemini'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'API design', 'Database design', 'Time series', 'Redis sorted sets'],
  summary:
    'Prices, charts and top movers for every trading pair on an exchange. API and database design only, the way the reported Gemini round scopes it, with a Redis sorted set follow-up.',
  prompt: `
<p>Design a crypto price dashboard for our exchange. <b>Focus on the API design and the database
design only.</b> Assume the matching engine already exists and publishes every trade to a stream
you can consume.</p>
<h3>Functional requirements</h3>
<ul>
  <li>Show every trading pair (BTC-USD, ETH-USD, SOL-USD and so on) with its last price, 24 hour
  change in percent, 24 hour high and low, and 24 hour volume.</li>
  <li>Open a pair to see a price chart over 1 hour, 1 day, 1 week, 1 month and 1 year.</li>
  <li>Prices on the dashboard update live while the page is open.</li>
  <li>A signed-in user keeps a watchlist of pairs.</li>
  <li>Bonus: show the top 10 gainers and top 10 losers over the last 24 hours.</li>
</ul>
<h3>Non-functional requirements</h3>
<ul>
  <li>Dashboard and chart reads return in under 100 ms at p99.</li>
  <li>Live prices reach the browser within about a second of the trade.</li>
  <li>Prices and volumes are exact. No rounding errors in stored values.</li>
</ul>
<h3>Scale</h3>
<ul>
  <li>300 trading pairs.</li>
  <li>2,000 trades a second on average, 20,000 at peak.</li>
  <li>1 million daily users, 100,000 with the dashboard open at peak.</li>
  <li>Keep chart history for 5 years.</li>
</ul>
`,
  source: `
<p>Reported for Gemini full-time loops. A candidate's LeetCode Discuss post,
"<a href="https://leetcode.com/discuss/interview-experience/5040574/Horrible-interview-experience-with-Gemini-Crypto/" target="_blank" rel="noreferrer">Horrible interview experience with Gemini Crypto</a>"
(post 5040574), describes being asked to design a crypto dashboard with the focus on API design and
database design, and says the bonus requirements were solved with a Redis sorted set.
<a href="https://www.techprep.app/blog/gemini-interview-process" target="_blank" rel="noreferrer">TechPrep's Gemini guide</a>
describes "a 60-minute session focused on API and database design" where interviewers ask for "a
specific feature, like an Order Book or a Crypto Dashboard".</p>
<p>The exact feature list, the scale numbers, the follow-ups other than sorted sets, and the rubric
are filled in here. The high-level stage is kept short on purpose, because the reported round scoped
it out.</p>
`,
  stages: {
    requirements: {
      guidance:
        'Confirm the scope (API and DB only, trades arrive on a stream) and size the data: how many candles a year of 1 minute data is, and how many live updates a second fan out.',
      rubric: [
        'Confirms the round is API and DB design only and that trades arrive from an existing stream, and does not spend time on the matching engine',
        'Sizes chart data: 300 pairs of 1 minute candles is about 158 million rows a year, so long ranges need coarser candles',
        'Notices live updates fan out to 100,000 open dashboards, so prices should be pushed at a fixed rate per pair, not per trade',
        'Calls out exact values: prices and amounts stored as decimals or integers in the smallest unit, never floats',
      ],
    },
    api: {
      guidance: 'Write the REST endpoints and the streaming channel with request and response shapes, including how chart ranges are asked for.',
      rubric: [
        'GET /v1/tickers (all pairs) and GET /v1/tickers/{pair} returning last price, 24h change, high, low and volume',
        'GET /v1/candles/{pair}?interval=1h&start=...&end=... where the client or server picks the interval from the range so a response is a few hundred points',
        'A WebSocket (or SSE) channel to subscribe to tickers for a list of pairs, sending snapshots then updates',
        'Watchlist endpoints (GET, PUT and DELETE /v1/users/me/watchlist/{pair}) and GET /v1/movers?direction=gainers&limit=10',
      ],
    },
    'data-model': {
      guidance: 'Tables and keys for candles, the latest ticker, the watchlist and movers. Say which store each lives in.',
      rubric: [
        'candles(pair, interval, bucket_start, open, high, low, close, volume) with primary key (pair, interval, bucket_start)',
        'Rollups: 1 minute candles rolled into 5 minute, 1 hour and 1 day candles, so a 1 year chart reads about 365 rows, not half a million',
        'Latest ticker per pair kept in memory or Redis (a hash per pair), not computed from the candles table on every read',
        'watchlist(user_id, pair) with primary key on both, in the relational store',
      ],
    },
    'high-level': {
      guidance: 'Keep this short: the minimum set of boxes the API and DB need. The reported round scoped the wider architecture out.',
      rubric: [
        'A consumer reads the trade stream and updates the current candle and the ticker for each pair',
        'Candles go to a time series friendly store (Postgres with TimescaleDB, or a partitioned table), tickers and movers to Redis',
        'API servers are stateless and read Redis for tickers and the candle store for charts',
        'A push service fans ticker updates out to WebSocket clients, throttled to about one update per pair per second',
      ],
    },
    'deep-dive': {
      guidance: 'Go deep on the bonus (top gainers and losers) and on keeping candles correct.',
      rubric: [
        'Keeps a Redis sorted set of pairs scored by 24h percent change (ZADD on each ticker update) and reads the top 10 with ZREVRANGE 0 9 and the bottom 10 with ZRANGE 0 9',
        'Explains why the sorted set fits: ZADD is O(log N) and a top N range is O(log N + N), because it is a skip list plus a hash table',
        'Computes the 24h change against the price 24 hours ago, using a rolling window of minute candles or a per pair sorted set scored by timestamp read with ZRANGEBYSCORE',
        'Makes candle updates idempotent per trade (trade id or sequence number) so a replayed stream does not double count volume',
      ],
    },
    'follow-ups': {
      guidance: 'Say where the design strains first, then take the follow-ups.',
      rubric: [
        'Handles a 10x traffic spike on tickers by serving them from Redis and a short lived cache, so the database sees no extra load',
        'Partitions candles by time (and archives or compresses old partitions) so 5 years of history stays cheap to keep and fast to query',
        'Handles a late or corrected trade by rewriting the affected candle and its rollups, keyed by bucket so the rewrite is idempotent',
        'Explains how a client that reconnects to the stream catches up (fresh snapshot, then updates)',
      ],
    },
  },
  followUps: [
    'The bonus: how do you return the top 10 gainers and losers over 24 hours fast, without scanning every pair?',
    'A user opens the 1 year chart for BTC-USD. How many rows does your query read, and how many points come back?',
    'BTC moves 8% in a minute and traffic goes 10x. Which of your reads hit the database?',
    'A trade arrives 30 seconds late, after its minute candle was closed. What do you do?',
    'Why not store prices as doubles? Show me what goes wrong.',
    'Now we want the top gainers over the last 1 hour too. What changes?',
  ],
  reference: `
<h3>Scope and numbers</h3>
<ul>
  <li>API and DB only. Trades come from the matching engine's stream, each with a trade id, pair,
  price, amount and time.</li>
  <li>1 minute candles: 300 pairs x 525,600 minutes is about 158 million rows a year, 790 million over
  5 years. Fine for a partitioned table, but a 1 year chart must read daily candles, not minutes.</li>
  <li>Live updates: 100,000 open dashboards. Pushing every trade (up to 20,000 a second) to each one
  is impossible, so send at most one ticker update per pair per second.</li>
  <li>Money is stored as <code>NUMERIC</code> or as integers in the smallest unit (satoshis, cents).
  0.1 + 0.2 is not 0.3 in a double.</li>
</ul>
<h3>API</h3>
<pre><code>GET /v1/tickers                         [{ "pair": "BTC-USD", "last": "61234.50", "change24h": "2.31",
                                           "high24h": "...", "low24h": "...", "volume24h": "..." }]
GET /v1/tickers/{pair}
GET /v1/candles/{pair}?interval=1m|5m|1h|1d&start=...&end=...
    range 1h -> 1m (60 points), 1d -> 5m (288), 1w -> 1h (168), 1m -> 4h or 1d, 1y -> 1d (365)
GET /v1/movers?direction=gainers|losers&limit=10
GET    /v1/users/me/watchlist
PUT    /v1/users/me/watchlist/{pair}
DELETE /v1/users/me/watchlist/{pair}
WS  /v1/stream   -> { "op": "subscribe", "channel": "ticker", "pairs": ["BTC-USD"] }
                 &lt;- snapshot, then updates at most once a second per pair</code></pre>
<p>Prices travel as strings in JSON so no client parses them into a float by accident.</p>
<h3>Database</h3>
<ul>
  <li><code>candles(pair, interval, bucket_start, open, high, low, close, volume)</code>, primary key
  (pair, interval, bucket_start), partitioned by month. TimescaleDB continuous aggregates (or a
  rollup job) build 5m, 1h, 4h and 1d candles from 1m ones.</li>
  <li><code>applied_trades</code>: the last applied sequence number per pair, so replays are
  skipped.</li>
  <li><code>watchlist(user_id, pair, added_at)</code>, primary key (user_id, pair).</li>
  <li>Redis: <code>ticker:{pair}</code> hash with last, open24h, high, low and volume.
  <code>movers:24h</code> sorted set, member = pair, score = 24h percent change.</li>
</ul>
<h3>Flow</h3>
<p>A consumer reads trades in order per pair, updates the open 1 minute candle in memory, writes it
when the minute closes (and upserts it every few seconds while open), updates the ticker hash, and
runs <code>ZADD movers:24h {change} {pair}</code>. API servers read Redis for tickers and movers and
the candle table for charts. A push service reads ticker changes and fans them out over WebSockets.</p>
<h3>Top movers</h3>
<ul>
  <li><code>ZREVRANGE movers:24h 0 9 WITHSCORES</code> is the top 10 gainers and
  <code>ZRANGE movers:24h 0 9 WITHSCORES</code> the top 10 losers. Redis sorted sets are a skip list
  plus a hash table: ZADD is O(log N) and the range is O(log N + 10).</li>
  <li>The 24h change needs the price 24 hours ago. Keep it from the minute candle at now minus 24h, or
  keep a per pair sorted set of recent prices scored by timestamp and read it with
  <code>ZRANGEBYSCORE</code>, trimming old entries with <code>ZREMRANGEBYSCORE</code>.</li>
  <li>A 1 hour window is another sorted set, <code>movers:1h</code>, updated the same way.</li>
</ul>
<h3>Follow-ups</h3>
<ul>
  <li>In a spike every dashboard read is Redis or a cached candle range. The database sees only
  candle writes, which do not grow with viewers.</li>
  <li>A late trade rewrites its minute candle (an upsert keyed by bucket) and marks the rollups for
  that bucket to be recomputed. Applying the same trade twice is prevented by its sequence number.</li>
  <li>A reconnecting client gets a fresh snapshot, then live updates.</li>
</ul>
`,
  hints: [
    'How many 1 minute candles does a 1 year chart cover? Should the query read them?',
    'Top 10 by a score that keeps changing: which Redis structure keeps members sorted by score?',
    'What type do you store a price in?',
  ],
})
