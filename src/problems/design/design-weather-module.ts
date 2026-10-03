import type { Problem } from '../types'
import { defineSystemDesign } from './define'

export const designWeatherModule: Problem = defineSystemDesign({
  slug: 'design-weather-module',
  title: 'Design a Weather Module for a CMS',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['hubspot'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'Caching', 'Batch ingestion', 'Consistency', 'Cost'],
  summary:
    'A CMS module that shows the weather for a zip code, fed by a best-effort hourly dump of XML files. Consistent for every visitor, never more than 10 minutes stale, and as cheap as you can make it.',
  prompt: `
<p>Our CMS lets customers drop modules onto their web pages. Design the backend for a new
<b>weather module</b>.</p>
<h3>Functional requirements</h3>
<ul>
  <li>A page author adds the weather module to a page and configures it with a US zip code.</li>
  <li>Visitors to that page see the current conditions (for example "Partly cloudy"), the current
  temperature, and today's high and low for that zip code.</li>
  <li>Expose an API that returns the weather for a given zip code.</li>
</ul>
<h3>Non-functional requirements</h3>
<ul>
  <li>Results are consistent across users: two visitors loading pages for the same zip code at the
  same moment see the same data.</li>
  <li>The data shown is never more than 10 minutes stale.</li>
</ul>
<h3>Data source</h3>
<ul>
  <li>The National Weather Service publishes a data dump about once an hour, on a best-effort basis:
  it can be late, and an hour can be skipped.</li>
  <li>The dump is a zip file of XML files, one per location, covering about 2,000 locations.</li>
</ul>
<h3>Scale (assume these if the interviewer does not say)</h3>
<ul>
  <li>200,000 published pages carry the module, across about 30,000 distinct zip codes.</li>
  <li>Pages with the module get 5,000 views a second at peak.</li>
</ul>
`,
  source: `
<p>HubSpot's own prep page says the backend system design round is about "designing a common web
application system from the ground up" and that "there won't be anything explicitly tricky from an
algorithmic perspective" (<a href="https://www.hubspot.com/careers/software-engineering-interview-prep" target="_blank" rel="noreferrer">HubSpot interview prep</a>).
The weather module is a reported HubSpot prompt: a 2024 candidate write-up on LeetCode Discuss
(post 5603690) gives the zip code module, the API by zip, consistent results across users, the
10 minute staleness limit, the best-effort hourly NWS dump of about 2,000 XML files in a zip, and the
follow-up "how can I creatively reduce the cost". Glassdoor lists related titles such as
"<a href="https://www.glassdoor.com/Interview/Design-a-weather-widget-that-retrieves-data-from-the-national-weather-service-ever-n-number-of-minutes-QTN_5143399.htm" target="_blank" rel="noreferrer">Design a weather widget that retrieves data from the national weather service every n minutes</a>",
and a <a href="https://www.teamblind.com/post/interviewing-for-hubspot-virtual-on-site-iacodsta" target="_blank" rel="noreferrer">Blind thread</a>
says HubSpot "always ask the same system design questions. Netflix and weather app".</p>
<p>The requirement wording above is reconstructed from that report, not copied from HubSpot. The
scale numbers, every follow-up other than the cost one, and the rubric are filled in here.</p>
`,
  stages: {
    requirements: {
      guidance:
        'Restate the problem, then ask the questions that change the design: what "10 minutes stale" is measured against when the source itself is hourly, how zip codes map to 2,000 locations, what to show when a dump is late. Do a quick estimate of the data size and the read rate.',
      rubric: [
        'Interprets "never more than 10 minutes stale" as picking up a new dump within 10 minutes of it being published, since the source itself only changes about hourly',
        'Notices that about 30,000 zip codes map onto only about 2,000 NWS locations, so zip codes need a lookup to their nearest location',
        'Asks what visitors see when the hourly dump is late or skipped, and settles on serving the last good data with its timestamp',
        'Estimates the whole dataset as tiny (2,000 locations at a few hundred bytes each is under 1 MB) and the read rate as about 5,000 per second at peak',
      ],
    },
    api: {
      guidance:
        'Write the public read endpoint and the endpoint the CMS editor uses to configure a module. Give request and response shapes and the error cases.',
      rubric: [
        'GET /v1/weather?zip=02139 returning conditions, current temperature, high, low, the location name and an as-of timestamp',
        'Configuring a module validates the zip code on save (400 or 422 for a zip with no mapped location) rather than failing at render time',
        'Returns 404 for an unknown zip and sets Cache-Control on the weather response so browsers and the CDN can share it',
        'Puts the data version or as-of time in the response so a client or a debugger can tell which dump it came from',
      ],
    },
    'data-model': {
      guidance:
        'Name the tables or keys, their primary keys, and where each one lives (database, cache, memory).',
      rubric: [
        'A zip to location table (zip primary key, location id) precomputed from each zip code\'s centroid to the nearest NWS location',
        'Observations keyed by (dump version, location id) with conditions, temperature, high, low and observed time',
        'A record per ingested dump (version, published at, ingested at, status) and a single "current version" pointer',
        'Keeps the module\'s configuration (module id, page id, zip) in the CMS\'s own store, separate from weather data',
      ],
    },
    'high-level': {
      guidance:
        'Draw the boxes and walk both paths: how a dump gets in, and how a page view gets weather out.',
      rubric: [
        'Explains why the hourly dump is pulled by a scheduled job, not per request: the source is a batch file and request traffic must never wait on it',
        'The ingest job polls every few minutes, detects a new dump by its timestamp, ETag or checksum, downloads, unzips, parses and validates before publishing',
        'Caches weather by zip (or by location) with a TTL under 10 minutes and serves all users from it, so the database is not on the read path',
        'Page render (server side or a client fetch) calls the weather API and never talks to the NWS directly',
      ],
    },
    'deep-dive': {
      guidance:
        'Pick the hardest requirement and go deep. Consistency across users and staleness are the interesting ones here.',
      rubric: [
        'Publishes a new dump atomically: writes all 2,000 rows under a new version, then flips the current version pointer, so no visitor sees half old and half new data',
        'Keeps every app server and cache on the same version (versioned cache keys, or the whole snapshot loaded by version), which is what makes results consistent across users',
        'Keeps serving the last good version when a dump is late, skipped or fails validation, and alerts when it is older than about 70 minutes',
        'Handles a partly malformed dump: rejects or skips bad files with a count and threshold, and never publishes an empty or truncated snapshot',
      ],
    },
    'follow-ups': {
      guidance:
        'Say what breaks first under load and what you would change, then take the interviewer\'s follow-ups one at a time.',
      rubric: [
        'Reduces cost by noticing the dataset is under 1 MB: hold the whole snapshot in each server\'s memory or publish it as static JSON files on a CDN, and drop the always-on database read path',
        'Puts a CDN in front of the weather API with max-age of a few minutes, so a traffic spike is absorbed at the edge rather than by the servers',
        'Runs ingest as a small scheduled function rather than an always-on service, and skips work when the dump has not changed',
        'Names a concrete next step for a new requirement (for example forecasts adding a time dimension to the observations key)',
      ],
    },
  },
  followUps: [
    'How can you creatively reduce the cost of this system?',
    'The NWS dump is two hours late. What does a visitor see, and how does anyone at the company find out?',
    'Two app servers picked up the new dump a minute apart. How do you stop two visitors from seeing different temperatures for the same zip?',
    'Half the XML files in this hour\'s dump are malformed. Walk me through what happens.',
    'A customer\'s page with the module hits the front page of Reddit: 20,000 views a second for one zip. What breaks first?',
    'Product now wants a 24 hour forecast in the module too. What changes in your data model?',
  ],
  reference: `
<h3>Requirements and numbers</h3>
<ul>
  <li>The source changes about once an hour, so "never more than 10 minutes stale" means a new dump
  must be live within 10 minutes of the NWS publishing it. Poll for it every 2 to 5 minutes.</li>
  <li>When the dump is late or skipped, keep serving the last good data and show its as-of time.
  Staleness is measured against what the source has published, not against the wall clock.</li>
  <li>About 30,000 zip codes map onto about 2,000 locations. Precompute zip to nearest location from
  zip centroids.</li>
  <li>Data size: 2,000 locations at about 300 bytes is about 600 KB. Reads: 5,000 per second at peak.
  The read path is the whole problem, and the data fits in memory many times over.</li>
</ul>
<h3>API</h3>
<pre><code>GET /v1/weather?zip=02139
200 { "zip": "02139", "location": "Boston, MA", "conditions": "Partly cloudy",
      "tempF": 61, "highF": 66, "lowF": 52,
      "observedAt": "2026-10-03T14:00:00Z", "version": "2026-10-03T14" }
Cache-Control: public, max-age=120
404 unknown zip

PUT /v1/modules/{moduleId}   { "zip": "02139" }   -> 200, or 422 if the zip has no location</code></pre>
<h3>Data model</h3>
<ul>
  <li><code>zip_locations(zip PK, location_id)</code>, about 30,000 rows, rebuilt when locations change.</li>
  <li><code>locations(location_id PK, name, lat, lon)</code>.</li>
  <li><code>dumps(version PK, published_at, ingested_at, status, files_ok, files_bad)</code>.</li>
  <li><code>observations(version, location_id, conditions, temp_f, high_f, low_f, observed_at)</code>,
  primary key (version, location_id). Keep the last day of versions for debugging.</li>
  <li><code>current_version</code>: one row or one Redis key.</li>
</ul>
<h3>High-level design</h3>
<ol>
  <li>A scheduled ingest job (cron or a scheduled cloud function) runs every few minutes,
  checks the dump's Last-Modified or ETag, and does nothing if it has not changed. On a new dump it
  downloads the zip, parses each XML file, validates it, writes every row under a new version, and
  only then flips <code>current_version</code>. Request traffic never touches the NWS.</li>
  <li>Stateless API servers hold the current snapshot in memory (or in Redis keyed by
  version and location), refreshed when the version changes. A request maps zip to location from
  an in-memory table and returns the row. A CDN caches responses for about 2 minutes.</li>
  <li>The module renders server side or fetches the API from the browser. Either way
  it reads our API, never the NWS.</li>
</ol>
<h3>Deep dive: consistency and staleness</h3>
<ul>
  <li>Readers only ever follow <code>current_version</code>, and it moves after all
  2,000 rows are written, so the publish is atomic and nobody sees half a dump.</li>
  <li>Servers poll the pointer every 30 seconds and swap their snapshot in one assignment, so for any
  version change the window where two servers disagree is under a minute, and the CDN TTL bounds the
  rest. Worst case staleness: poll interval (5 min) plus pointer poll plus CDN TTL (2 min), under 10.</li>
  <li>A dump with more than a few percent bad files, or missing locations, is marked failed
  and not published. The last good version stays live, and an alert fires when it is over about 70
  minutes old.</li>
</ul>
<h3>Cost</h3>
<ul>
  <li>The dataset is under 1 MB. The cheapest design writes one static JSON file per location (or one
  file for all) to object storage on each new dump and serves it through a CDN. No database or app
  servers on the read path at all, and the CDN absorbs any traffic spike.</li>
  <li>Ingest is a few seconds of work every few minutes, so a scheduled function beats an always-on
  service. Skip the download when the ETag has not changed.</li>
  <li>Only parse locations some module actually uses, and cache the same response for every page that
  shares a zip.</li>
</ul>
`,
  hints: [
    'The source only changes hourly. What is "10 minutes stale" measured against?',
    'How big is the whole dataset? Does it even need a database on the read path?',
    'Consistency across users is about every server switching to a new dump at the same moment.',
  ],
})
