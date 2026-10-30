import type { Problem } from '../types'
import { defineSystemDesign } from './define'

export const designUrlShortener: Problem = defineSystemDesign({
  slug: 'design-url-shortener',
  title: 'Design a URL Shortener',
  difficulty: 'Easy',
  budgetMinutes: 45,
  companies: ['hubspot'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'Key generation', 'Caching', 'Read heavy'],
  summary:
    'Short links for a marketing tool: create, redirect, custom aliases, expiry and click counts. Read heavy at 100 to 1, and the redirect has to stay fast.',
  prompt: `
<p>Design a URL shortener, including the frontend and the backend. Marketers use it to share
short links in emails and social posts.</p>
<h3>Functional requirements</h3>
<ul>
  <li>A signed-in user pastes a long URL and gets back a short link such as
  <code>https://sho.rt/aZ3k9Qx</code>.</li>
  <li>Anyone who opens the short link is redirected to the long URL.</li>
  <li>A user can choose a custom alias instead, such as <code>sho.rt/spring-sale</code>.</li>
  <li>A link can have an expiry date, after which it stops redirecting.</li>
  <li>The owner can see how many times each of their links was clicked.</li>
</ul>
<h3>Non-functional requirements</h3>
<ul>
  <li>Redirects are fast: under 50 ms at p99, measured at our servers.</li>
  <li>Redirects stay up even when link creation is degraded.</li>
  <li>Short codes should not be guessable one after another.</li>
</ul>
<h3>Scale</h3>
<ul>
  <li>100 million new links a month.</li>
  <li>100 redirects for every link created.</li>
  <li>Links are kept for 5 years.</li>
</ul>
`,
  source: `
<p>A URL shortener is a reported HubSpot prompt: a Glassdoor review quotes "Design a URL shortener
including the frontend and the backend"
(<a href="https://www.glassdoor.fr/Entretien/HubSpot-Entretien-E227605-RVW18016054.htm" target="_blank" rel="noreferrer">Glassdoor</a>),
and <a href="https://codemia.io/guides/hubspot-software-engineer" target="_blank" rel="noreferrer">Codemia's HubSpot guide</a>
lists it as a sample question. HubSpot's
<a href="https://www.hubspot.com/careers/software-engineering-interview-prep" target="_blank" rel="noreferrer">prep page</a>
describes the round as "designing a common web application system from the ground up".</p>
<p>The feature list, the scale numbers, the follow-ups and the rubric are filled in here. The key
space numbers follow <a href="https://bytebytego.com/courses/system-design-interview/design-a-url-shortener" target="_blank" rel="noreferrer">ByteByteGo's URL shortener chapter</a>.</p>
`,
  stages: {
    requirements: {
      guidance:
        'Confirm what is in scope (aliases, expiry, analytics, accounts) and do the back of the envelope numbers: writes per second, reads per second, storage over 5 years, and how many codes you need.',
      rubric: [
        'Confirms custom aliases, expiry and click counts are in scope and that only signed-in users create links',
        'Estimates about 40 link creations per second and about 4,000 redirects per second on average (100 million a month, 100 to 1), with a peak several times higher',
        'Estimates 6 billion links over 5 years and storage in the low terabytes at a few hundred bytes per link',
        'Says redirects need higher availability than link creation, so the two paths can degrade separately',
      ],
    },
    api: {
      guidance: 'Write the create, redirect and stats endpoints with request, response and status codes.',
      rubric: [
        'POST /api/links with longUrl, optional alias and optional expiresAt, returning the code and the short URL',
        'GET /{code} answers with a redirect and a Location header, and explains the choice: 302 so every click reaches the server and is counted, 301 only if counting does not matter',
        'GET /api/links/{code}/stats (or a list of the owner\'s links with counts), only for the link\'s owner',
        'Error cases: 409 when an alias is taken, 400 for an invalid URL, 404 for an unknown code and 410 (or 404) for an expired one',
      ],
    },
    'data-model': {
      guidance: 'Name the tables or keys and their primary keys, and say which store you chose and why.',
      rubric: [
        'links keyed by code: code, long_url, owner_id, created_at, expires_at',
        'An index on owner_id for the owner\'s list of links',
        'Explains the store choice: the redirect is a single key lookup with no joins, so a key value store or a primary key read on a relational table both work',
        'Keeps click counts apart from the link row (a counter table or aggregated events), instead of an UPDATE on every redirect',
      ],
    },
    'high-level': {
      guidance: 'Draw the create path and the redirect path. Explain how a short code is made.',
      rubric: [
        'Diagram with clients, a load balancer, stateless app servers, a cache, the database, and separate create and redirect paths',
        'Generates codes as base62 of a unique id (a counter or id ranges) or as random strings with a uniqueness check on insert',
        'Shows that 7 base62 characters give 62^7, about 3.5 trillion codes, far more than 6 billion links',
        'The redirect reads the cache first (for example Redis), falls back to the database on a miss, and fills the cache',
      ],
    },
    'deep-dive': {
      guidance: 'Go deep on code generation at scale, the cache, or analytics. Pick the one you think is riskiest.',
      rubric: [
        'Stops two servers minting the same code: a central service hands each server a range of ids, or a unique constraint on code plus retry for random codes',
        'Sizes the cache from the power law of clicks: a small share of links get most redirects, so caching the hot set (a few GB) gives a high hit rate',
        'Records clicks asynchronously (a queue or log, aggregated in batches) so counting never slows the redirect',
        'Expired links are rejected on read, with a background job to clean them up, so expiry does not depend on the cleanup running on time',
      ],
    },
    'follow-ups': {
      guidance: 'Say where it breaks first and what you would do, then answer the follow-ups.',
      rubric: [
        'Makes codes non-sequential: random codes, or the counter passed through a reversible shuffle or cipher before encoding',
        'Handles one viral link with the cache and CDN or edge caching of the redirect',
        'Rate limits link creation per user and checks long URLs against a malware or phishing list',
        'Names the next scaling step: read replicas for the redirect path, then sharding links by code',
      ],
    },
  },
  followUps: [
    'Your id counter lives in one database. What happens to link creation when that database is down?',
    'One link goes viral: 50,000 redirects a second for a single code. Walk me through a request.',
    'Marketing wants clicks per day per country. Where does that data come from without slowing the redirect?',
    'Someone is walking through your short codes one by one to find private links. What do you change?',
    'A user wants to change where an existing short link points. What does that do to your cache?',
  ],
  reference: `
<h3>Numbers</h3>
<ul>
  <li>100M links a month is about 40 writes a second. At 100 to 1 that is about 4,000 redirects a
  second on average, say 20,000 at peak.</li>
  <li>5 years is 6 billion links. At about 500 bytes each, about 3 TB.</li>
  <li>62^6 is about 57 billion and 62^7 about 3.5 trillion. Seven characters leave plenty of room,
  which also keeps random codes sparse and hard to guess.</li>
</ul>
<h3>API</h3>
<pre><code>POST /api/links      { "longUrl": "...", "alias": "spring-sale"?, "expiresAt": "..."? }
  201 { "code": "aZ3k9Qx", "shortUrl": "https://sho.rt/aZ3k9Qx" }
  409 alias taken, 400 invalid URL
GET  /{code}         302 Location: long URL   (404 unknown, 410 expired)
GET  /api/links?owner=me            the owner's links with click counts
GET  /api/links/{code}/stats        clicks by day, owner only</code></pre>
<p>302 rather than 301: a 301 is cached by browsers, so repeat clicks never reach us and the counts
undercount. 301 saves load only when analytics do not matter.</p>
<h3>Data model</h3>
<ul>
  <li><code>links(code PK, long_url, owner_id, created_at, expires_at)</code>, index on owner_id.</li>
  <li><code>link_clicks_daily(code, day, country, clicks)</code>, written by the aggregator.</li>
  <li>Any store with fast single key reads fits. Postgres is fine at 4,000 reads a second behind a
  cache, and a key value store such as DynamoDB or Cassandra fits if it grows past one node.</li>
</ul>
<h3>Design</h3>
<ol>
  <li>A load balancer sits in front of stateless app servers. Create and redirect run as separate
  services or at least separate pools, so a creation outage does not take redirects down.</li>
  <li>Each app server leases a block of ids (say 10,000) from a counter service,
  runs each id through a reversible shuffle, and base62 encodes it. No collisions and no per-link
  round trip. Custom aliases are inserted with a unique constraint and return 409 on conflict.</li>
  <li>A redirect reads Redis by code, falls back to the database on a miss and fills the cache with a
  TTL. It checks expiry on every read, emits a click event to a queue and returns the 302.</li>
  <li>A consumer aggregates click events into daily counts in batches.</li>
</ol>
<h3>Bottlenecks and follow-ups</h3>
<ul>
  <li>If the counter service is down, servers keep minting from the blocks they already hold, so
  creation survives a short outage.</li>
  <li>A viral link is one hot cache key. Redis handles that easily, and a CDN can cache the redirect
  for a short TTL if analytics can come from CDN logs.</li>
  <li>Enumeration is stopped by the shuffle (or random codes) plus rate limits on 404s per IP.</li>
  <li>Editing the target means updating the row and deleting the cache key. With CDN caching, also
  purge the edge or keep the edge TTL short.</li>
  <li>Scale next: read replicas for redirects, then shard links by code.</li>
</ul>
`,
  hints: [
    'Do the numbers first. Reads outnumber writes 100 to 1, so the redirect path is the design.',
    'How many characters of base62 do you need for 6 billion codes?',
    'Counting clicks must not slow the redirect down.',
  ],
})
