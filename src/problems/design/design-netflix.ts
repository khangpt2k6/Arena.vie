import type { Problem } from '../types'
import { defineSystemDesign } from './define'

export const designNetflix: Problem = defineSystemDesign({
  slug: 'design-netflix',
  title: 'Design Netflix',
  difficulty: 'Advanced',
  budgetMinutes: 60,
  companies: ['hubspot'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'Video streaming', 'CDN', 'Search', 'High write volume'],
  summary:
    'Browse, search and watch videos, and pick up where you left off on any device. The most reported HubSpot system design prompt for interns.',
  prompt: `
<p>Design a video streaming service like Netflix.</p>
<h3>Functional requirements</h3>
<ul>
  <li>Users browse a home page of titles (movies and series, with episodes).</li>
  <li>Users search the catalog by title, actor or genre.</li>
  <li>Users watch a title on a phone, a laptop or a TV, at a quality that suits their connection.</li>
  <li>The service keeps track of where each user left off, so they can resume on any device, and the
  home page shows a "Continue watching" row.</li>
  <li>Our content team uploads new titles. Recommendations are out of scope.</li>
</ul>
<h3>Non-functional requirements</h3>
<ul>
  <li>Playback starts within 2 seconds and rarely stalls.</li>
  <li>Highly available: browsing and playback keep working when parts of the system fail.</li>
  <li>Resume position can be a few seconds behind, but must not be lost.</li>
</ul>
<h3>Scale</h3>
<ul>
  <li>200 million subscribers, 100 million daily active.</li>
  <li>10 million concurrent streams at peak, at about 5 Mbps on average.</li>
  <li>A catalog of 20,000 titles, about 1 million video files once episodes are counted.</li>
</ul>
`,
  source: `
<p>The most reported HubSpot system design prompt for interns and new grads. A
<a href="https://www.jointaro.com/interviews/companies/hubspot/experiences/software-eningeering-intern-london-england-october-1-2025-no-offer-positive-16794016/" target="_blank" rel="noreferrer">Taro report</a>
from an October 2025 intern loop lists "1-hour system design (Netflix)", and the candidate was not
given an offer despite answers they believed were correct. A Glassdoor question is titled
"<a href="https://www.glassdoor.com/Interview/System-design-interviews-Netflix-system-design-view-search-and-keep-track-of-where-users-left-off-Weather-module-that-QTN_6471651.htm" target="_blank" rel="noreferrer">Netflix system design (view, search, and keep track of where users left off)</a>",
other intern reviews quote "How would you design an online video streaming service?", and a
<a href="https://www.teamblind.com/post/interviewing-for-hubspot-virtual-on-site-iacodsta" target="_blank" rel="noreferrer">Blind thread</a>
says HubSpot "always ask the same system design questions. Netflix and weather app".</p>
<p>The view, search and resume requirements come from those reports. The scale numbers, the
non-functional requirements, the follow-ups and the rubric are filled in here. The CDN facts come
from <a href="https://openconnect.netflix.com/en/" target="_blank" rel="noreferrer">Netflix Open Connect</a>.</p>
`,
  stages: {
    requirements: {
      guidance:
        'Confirm the three core flows (browse and search, play, resume) and what is out of scope. Then do the two numbers that shape everything: streaming bandwidth and resume write rate.',
      rubric: [
        'Names the core flows (browse, search, play, resume) and puts recommendations and billing out of scope',
        'Estimates peak bandwidth: 10 million streams at 5 Mbps is about 50 Tbps, which no single data center can serve, so video must come from a CDN',
        'Estimates resume writes: 10 million viewers saving position every 10 to 30 seconds is several hundred thousand writes a second',
        'Separates the read heavy, cacheable catalog from the write heavy watch progress',
      ],
    },
    api: {
      guidance: 'Write the endpoints the client calls for the home page, search, starting playback, and saving progress.',
      rubric: [
        'GET /v1/home for rows of titles (including Continue watching) and GET /v1/search?q= with paging',
        'POST /v1/playback/{titleId} (or GET) returning a manifest URL (HLS or DASH) with signed URLs for nearby CDN servers, plus the resume position',
        'PUT /v1/progress/{titleId} with position seconds, sent every few seconds and on pause or exit, scoped to the profile',
        'An internal upload API for the content team that starts an asynchronous encoding job and returns a job id',
      ],
    },
    'data-model': {
      guidance: 'Tables and keys for the catalog, video files, users and watch progress. Pick a store for each and say why.',
      rubric: [
        'Catalog tables: titles, seasons and episodes, plus video assets per episode (resolution, bitrate, codec, storage path) in a relational store',
        'Watch progress keyed by (profile_id, title_id) with position, duration and updated_at, in a store built for heavy writes (Cassandra or DynamoDB)',
        'Video files in object storage as short segments per bitrate, never in a database',
        'A search index (Elasticsearch or OpenSearch) built from the catalog, with title, cast and genre fields',
      ],
    },
    'high-level': {
      guidance: 'Draw the upload and encoding pipeline, the playback path, and the browse and progress paths.',
      rubric: [
        'Upload goes to object storage, then an encoding pipeline transcodes it into several resolutions and bitrates, cut into segments of a few seconds',
        'Video bytes are served from a CDN close to the user (Netflix runs its own, Open Connect, with servers inside ISPs), never from the app servers',
        'The client uses adaptive bitrate streaming: it reads a manifest and switches quality per segment based on measured bandwidth',
        'App servers behind a load balancer handle home, search, playback start and progress, with caches in front of the catalog',
      ],
    },
    'deep-dive': {
      guidance: 'Pick one and go deep: resume across devices, getting content onto the CDN, or playback start time.',
      rubric: [
        'The client sends its position every 10 to 30 seconds and on pause or exit, and the write is an upsert by (profile_id, title_id) where the newest timestamp wins',
        'Continue watching reads that profile\'s recent progress rows, ordered by updated_at, which the partition key makes one cheap query',
        'Pushes popular titles to CDN servers ahead of demand (for example overnight, off peak) rather than only filling caches on a miss',
        'Playback start is fast because the manifest, the first segments at a low bitrate and the resume position come back from one call to a nearby server',
      ],
    },
    'follow-ups': {
      guidance: 'Say where the design strains first, then take the follow-ups.',
      rubric: [
        'A big premiere at midnight: content is on the CDN before release, and the catalog and home pages are cached, so the origin sees little extra load',
        'When a CDN server fails, the client fails over to another server in the manifest and carries on from the next segment',
        'Protects content with DRM and short lived signed URLs',
        'Names a cost lever: per title encoding ladders, newer codecs, or not storing every bitrate for unpopular titles',
      ],
    },
  },
  followUps: [
    'A user pauses on their phone and opens the same episode on their TV ten seconds later. What does the TV show, and why?',
    'A huge new season drops at midnight worldwide. What happens at 00:00:01, and what did you do beforehand?',
    'The CDN server a viewer is streaming from dies mid episode. What does the viewer see?',
    'Your progress store takes 500,000 writes a second. Why that store, and how do you size it?',
    'How do you stop someone from downloading the video files and sharing them?',
    'Storage for every title at every bitrate is expensive. How do you cut it?',
  ],
  reference: `
<h3>Numbers that shape the design</h3>
<ul>
  <li>10 million streams at 5 Mbps is 50 Tbps. That has to come from a CDN spread across ISPs. Netflix
  serves its video from Open Connect servers placed inside ISP networks and at exchange points.</li>
  <li>Progress: 10 million viewers writing every 20 seconds is about 500,000 writes a second, small
  rows, mostly overwrites. That calls for a write optimized store.</li>
  <li>The catalog is small (20,000 titles) and read heavy. Cache it everywhere.</li>
</ul>
<h3>API</h3>
<pre><code>GET  /v1/home                         rows of titles, including Continue watching
GET  /v1/search?q=...&cursor=...
POST /v1/playback/{titleId}           { "manifestUrl": "https://oca-17.isp.example/...m3u8?sig=...",
                                        "fallbackServers": [...], "resumeAt": 1312 }
PUT  /v1/progress/{titleId}           { "positionSec": 1330, "clientTime": "..." }   every ~20 s and on pause
POST /internal/titles/{id}/uploads    -> 202 { "jobId": "..." }</code></pre>
<h3>Data model</h3>
<ul>
  <li>Postgres (replicated): <code>titles</code>, <code>seasons</code>, <code>episodes</code>,
  <code>video_assets(episode_id, resolution, bitrate, codec, path)</code>, plus users and profiles.</li>
  <li>Cassandra: <code>watch_progress(profile_id, title_id, episode_id, position_sec, duration_sec,
  updated_at)</code>, partition key profile_id, clustering by title_id.</li>
  <li>Object storage: segments of 2 to 6 seconds for every bitrate of every episode.</li>
  <li>OpenSearch: one document per title with name, cast, genres and a popularity score.</li>
</ul>
<h3>Design</h3>
<ol>
  <li>The content team uploads a master file to object storage. A job queue fans
  it out to encoding workers that produce a bitrate ladder (240p to 4K) in segments, plus manifests.
  The output is pushed to CDN servers ahead of release, popular titles everywhere and the long tail
  on demand.</li>
  <li>Stateless API servers behind a load balancer. Home rows and title metadata
  are cached. Search goes to OpenSearch.</li>
  <li>To start playback the client asks the playback service, which checks the subscription, picks nearby
  healthy CDN servers, signs URLs and returns the manifest and the resume position. The client
  streams segments from the CDN and switches bitrate per segment as bandwidth changes.</li>
  <li>The client sends its position every 20 seconds and on pause or exit. The progress service
  upserts into Cassandra, last write by client timestamp wins. Continue watching is one partition
  read for the profile.</li>
</ol>
<h3>Follow-ups</h3>
<ul>
  <li>Moving from phone to TV works because the pause sent a final position, so the TV's playback call returns it. If the pause
  write was lost, the TV is at most one heartbeat behind.</li>
  <li>For a midnight premiere the files have been on the CDN for days and home pages are cached, so the
  spike is mostly CDN traffic, which is what it is built for. Playback start calls scale out
  horizontally.</li>
  <li>If a CDN server fails, the manifest lists alternates, and the client retries the next segment elsewhere.
  The player's buffer hides the switch.</li>
  <li>DRM licences and short lived signed URLs protect content. Encode each title with its own ladder
  and newer codecs to cut storage and bandwidth.</li>
</ul>
`,
  hints: [
    'Work out the peak bandwidth first. Can your servers send that?',
    'Video is cut into small segments at several bitrates. Who picks the bitrate?',
    'Resume is a heavy, tiny write per viewer every few seconds. Which store is built for that?',
  ],
})
