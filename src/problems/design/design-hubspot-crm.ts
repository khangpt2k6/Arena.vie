import type { Problem } from '../types'
import { defineSystemDesign } from './define'

export const designHubspotCrm: Problem = defineSystemDesign({
  slug: 'design-hubspot-crm',
  title: 'Design a Simplified CRM',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['hubspot'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'Multi-tenant', 'Search', 'Data modelling', 'Many to many'],
  summary:
    'A multi-tenant CRM with contacts, companies and deals, associations between them, and search over millions of records per customer account.',
  prompt: `
<p>Design a simplified CRM, like the core of HubSpot's. Each customer business has its own account
(we call it a portal) and keeps its own records.</p>
<h3>Functional requirements</h3>
<ul>
  <li>Three record types: <b>contacts</b> (people), <b>companies</b> and <b>deals</b> (a potential
  sale with an amount, a pipeline stage and a close date).</li>
  <li>Create, read, update and delete records through a web app and a public REST API.</li>
  <li>Associate records with each other: a contact works at one or more companies, a deal involves
  several contacts and a company. Opening a record shows its associated records.</li>
  <li>Search and filter records in a list view: by name or email, and by property filters such as
  "deal stage is Closed won and amount over 10,000", sorted and paged.</li>
  <li>Customers can add their own custom properties to each record type.</li>
</ul>
<h3>Non-functional requirements</h3>
<ul>
  <li>One portal can never see another portal's data.</li>
  <li>Record pages load in under 200 ms. List and search results come back in under 500 ms at p95.</li>
  <li>A record saved in the UI shows up in search within a few seconds.</li>
</ul>
<h3>Scale</h3>
<ul>
  <li>100,000 portals. Most have under 50,000 contacts, the largest has 10 million.</li>
  <li>About 2 billion records in total.</li>
  <li>5,000 writes a second and 50,000 reads a second at peak, including API traffic and CSV imports
  of up to a million rows.</li>
</ul>
`,
  source: `
<p>A simplified version of HubSpot's own CRM has been mentioned as a HubSpot system design prompt,
but no public candidate write-up could be found to link, so treat it as the least well sourced
problem in this set. Public prep guides list close relatives:
<a href="https://www.techinterview.org/companies/hubspot/" target="_blank" rel="noreferrer">techinterview.org</a>
gives "design the CRM search supporting complex filter queries" with 10 million records per tenant,
and <a href="https://codemia.io/guides/hubspot-software-engineer" target="_blank" rel="noreferrer">Codemia</a>
lists "a search and filtering system for a CRM with millions of contacts". HubSpot's
<a href="https://www.hubspot.com/careers/software-engineering-interview-prep" target="_blank" rel="noreferrer">prep page</a>
asks candidates to "tie technical solutions back to customers problems" and to discuss "data storage
considerations, reliability, performance, and how the system will scale".</p>
<p>The requirements, the scale numbers, the follow-ups and the rubric are filled in here.</p>
`,
  stages: {
    requirements: {
      guidance:
        'Pin down the record types, what an association is, what search has to support, and the multi-tenant shape: how many portals and how uneven they are.',
      rubric: [
        'States that every record belongs to exactly one portal and every query is scoped by portal, and treats tenant isolation as a hard requirement',
        'Notices the skew: most portals are small but one has 10 million contacts, so the design must handle a single huge tenant',
        'Separates the two read shapes: fetch one record with its associations (fast, by id) and filtered list search (by properties, sorted, paged)',
        'Estimates storage roughly (2 billion records at about 1 KB each is about 2 TB before indexes) and the 10 to 1 read to write ratio',
      ],
    },
    api: {
      guidance: 'Write the object, association and search endpoints. Show how paging works and how a bulk import is accepted.',
      rubric: [
        'Generic object endpoints: POST, GET, PATCH and DELETE on /v1/objects/{type}/{id}, with the portal taken from the auth token rather than the URL',
        'Association endpoints, for example PUT and DELETE /v1/objects/{type}/{id}/associations/{toType}/{toId}, and GET with ?associations=companies',
        'POST /v1/objects/{type}/search with filters, a sort and a cursor for paging, rather than offset paging over millions of rows',
        'Bulk import is asynchronous: upload returns a job id, and the client polls or gets a webhook when the job is done',
      ],
    },
    'data-model': {
      guidance: 'Tables, keys and indexes. Decide how custom properties are stored and how associations are stored.',
      rubric: [
        'Every table\'s primary key starts with portal_id, for example contacts(portal_id, contact_id, email, name, owner_id, created_at, updated_at)',
        'Associations in their own table (portal_id, from_type, from_id, to_type, to_id, label), indexed in both directions, because they are many to many',
        'Custom properties as property definitions per portal plus values in a JSON column (or a key value table), with the trade-off named',
        'Unique (portal_id, email) on contacts and (portal_id, domain) on companies to stop duplicates',
      ],
    },
    'high-level': {
      guidance: 'Draw the write path and the two read paths, and show where search lives.',
      rubric: [
        'A relational store as the source of truth, sharded by portal_id so a portal\'s records and associations sit together',
        'A search index (Elasticsearch or OpenSearch) for list views and filters, kept separate from the primary store',
        'The search index is fed from the primary store by change data capture or an outbox and a queue, not by dual writes from the app',
        'Record pages read from the primary store by id (plus a cache), so they do not depend on the search index being current',
      ],
    },
    'deep-dive': {
      guidance: 'Pick one: search at scale, the 10 million contact tenant, or keeping the index in step with the database.',
      rubric: [
        'Search documents carry portal_id, every query filters on it, and documents are routed to shards by portal_id so a query hits few shards',
        'Gives the 10 million contact portal its own shard (in the database and the search index) instead of letting it overload a shared one',
        'Explains index lag: a save is written to the database first and appears in search a moment later, and the UI shows the saved record from the database meanwhile',
        'Makes index updates idempotent and ordered per record (version number or updated_at), so a retried or out of order event never overwrites newer data',
      ],
    },
    'follow-ups': {
      guidance: 'Say what breaks first, then answer the follow-ups.',
      rubric: [
        'Runs CSV imports through a queue with batched inserts and per portal rate limits, so one import does not starve other portals',
        'Handles merging two duplicate contacts: move associations to the survivor, keep a redirect from the old id, reindex both',
        'Deleting a company with many associations is done asynchronously (soft delete, then a background job), not in one request',
        'Mentions a tenant aware rate limit on the public API and auditing or a full delete path for privacy requests (GDPR)',
      ],
    },
  },
  followUps: [
    'A user creates a contact and it is missing from their contact list for a few seconds. Is that a bug? What do you tell them, and what do you change?',
    'One portal has 10 million contacts and every one of their list views is slow. Where does the time go, and what do you do?',
    'A customer imports a 1 million row CSV while 99,999 other portals are working. How do you keep everyone else fast?',
    'Two contacts turn out to be the same person. Walk me through merging them.',
    'A customer deletes a company with 50,000 associated contacts. What happens?',
    'How would you let customers filter on custom properties they defined themselves?',
  ],
  reference: `
<h3>Requirements and numbers</h3>
<ul>
  <li>Every record, association and query is scoped to one portal. Isolation is enforced in the data
  layer (portal_id in every key and every query), not left to each endpoint.</li>
  <li>2 billion records at about 1 KB is about 2 TB, plus indexes. 50,000 reads and 5,000 writes a
  second at peak.</li>
  <li>The tenant size is skewed. The 10 million contact portal is a design input, not an edge case.</li>
</ul>
<h3>API</h3>
<pre><code>POST   /v1/objects/{type}                  create (type = contacts | companies | deals)
GET    /v1/objects/{type}/{id}?associations=companies,deals
PATCH  /v1/objects/{type}/{id}
DELETE /v1/objects/{type}/{id}
PUT    /v1/objects/{type}/{id}/associations/{toType}/{toId}
POST   /v1/objects/{type}/search  { "filters": [{"property":"dealstage","op":"EQ","value":"closedwon"},
                                                 {"property":"amount","op":"GT","value":10000}],
                                    "sort": "-amount", "limit": 50, "after": "cursor" }
POST   /v1/imports  (CSV)  -> 202 { "jobId": "..." },  GET /v1/imports/{jobId}</code></pre>
<p>The portal comes from the OAuth token or session, never from a parameter the caller controls.</p>
<h3>Data model</h3>
<ul>
  <li><code>contacts(portal_id, contact_id, email, first_name, last_name, owner_id, properties JSONB,
  created_at, updated_at)</code>, primary key (portal_id, contact_id), unique (portal_id, email).</li>
  <li><code>companies(portal_id, company_id, name, domain, properties, ...)</code>, unique
  (portal_id, domain). <code>deals(portal_id, deal_id, name, amount, stage, pipeline_id,
  close_date, properties, ...)</code>.</li>
  <li><code>associations(portal_id, from_type, from_id, to_type, to_id, label)</code>, primary key
  on all of them and a second index on (portal_id, to_type, to_id). Or write both directions.</li>
  <li><code>property_definitions(portal_id, object_type, name, type, options)</code>. Values live in
  the JSONB column. Simple to write, and the search index makes them filterable.</li>
</ul>
<h3>Design</h3>
<ol>
  <li>A Postgres (or MySQL) cluster sharded by portal_id. A portal's records and associations live on
  one shard, so a record page with its associations is a few indexed reads on one machine. Small
  portals share shards. The largest portals get their own.</li>
  <li>Writes commit to the database and record an outbox row (or rely on CDC from the log). A
  consumer turns changes into search documents and indexes them into OpenSearch, routed by
  portal_id. Lag is a second or two.</li>
  <li>List views and filters query the search index. Record pages read the database by id, with a
  short lived cache.</li>
  <li>Imports go to object storage, then a queue. Workers insert in batches with a per portal
  concurrency limit.</li>
</ol>
<h3>Deep dive</h3>
<ul>
  <li>Index updates carry the record's version. The indexer drops any event older than what is
  indexed, so retries and reordering are safe.</li>
  <li>Right after a save, the UI shows the record from the API response and merges it into the list,
  so index lag is not visible to the person who made the change.</li>
  <li>The 10 million contact portal gets dedicated database and index shards, and its list views use
  cursor paging and only the filters that are indexed.</li>
</ul>
<h3>Follow-ups</h3>
<ul>
  <li>Merging two contacts moves associations to the survivor in a transaction, records the merged id
  so old links and API calls resolve, and reindexes both.</li>
  <li>Deleting a company with 50,000 associations is a soft delete and a background job that removes
  associations in batches.</li>
  <li>Per portal API rate limits keep one integration from hurting everyone else on its shard.</li>
</ul>
`,
  hints: [
    'Two very different reads: one record by id, and a filtered list over millions. Do they belong in the same store?',
    'What is the first column of every primary key in a multi-tenant system?',
    'An association is many to many. Where does it live?',
  ],
})
