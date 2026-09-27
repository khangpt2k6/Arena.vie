# Problem catalog

Fifty object oriented design problems that show up in new grad and intern hiring, compiled from
public interview banks, community solution repositories and the published structure of the
assessments themselves. Sources are listed at the bottom.

Status tells you where each one stands in this app.

| Status | Meaning |
| --- | --- |
| shipped | Implemented, with a reference solution and a verified test suite |
| queued | Next in line, spec is clear enough to build directly |
| backlog | Worth building, needs the command protocol designed first |

A note on sourcing. Names in Track A are how the community describes these assessments, not official
CodeSignal titles, because the real question bank is not public. Bank System and In-Memory Database
are the two confirmed by name in the LibreSignal practice framework. Everything else in that track
comes from candidate write ups. Tracks B and C are named exactly as their sources name them.

## Track A: multi-level simulation

The industry coding assessment format. One scenario, four levels, each level assuming everything
before it. This is what companies like Ramp, eBay and Capital One screen with. The published
structure is four levels where level 1 is core functionality and level 4 is an integration
challenge such as merging entities or querying history.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 1 | Banking System | Accounts, transfers, top spender ranking, scheduled payments with cashback, account merge with historical balance | queued |
| 2 | In-Memory Database | Set and get by field, scan by prefix, time to live on records, backup and restore at a timestamp | queued |
| 3 | File Hosting Service | File CRUD, prefix and suffix search with ranking, per user quotas and merges, snapshot restore | shipped |
| 4 | Overheat Prevention Controller | Shared budget allocation, feedback loop between cooling and capacity, shutdown and restart thresholds | shipped |
| 5 | In-Memory File System | Directory tree, path resolution, recursive listing, copy and move, disk usage rollup | queued |
| 6 | Cloud Storage Service | Object put and get, per user capacity, prefix queries, versioning, lifecycle rules | backlog |
| 7 | Inventory Management System | Stock levels, reservations, restock thresholds, supplier ordering, warehouse transfers | backlog |
| 8 | Build Scheduler | Priority queue over an injected clock, prerequisites and cycle refusal, retry with backoff and a clock that skips ahead, a backoff rule the judge writes | shipped |
| 9 | Ride Dispatch Simulator | Driver and rider matching, surge pricing, trip lifecycle, cancellation policy | backlog |
| 10 | Order Fulfilment Pipeline | Cart to order, payment states, partial shipment, refund queue, spending limits | backlog |

Problems 1 and 10 map onto what recent Ramp assessments are reported to cover: bank transaction
systems, refund queues and spending limits.

## Track B: classic object oriented design

The whiteboard and machine coding staples. Ordered roughly by how often they appear across the
sources. The first block is what the high frequency lists agree on.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 11 | Parking Lot | Ownership hierarchy, spot assignment policy, size fitting, billing | shipped |
| 12 | Vending Machine | State machine, transactions, change calculation, inventory | shipped |
| 13 | Elevator System | State machine plus scheduling, request queues, direction logic | queued |
| 14 | ATM | Transaction lifecycle, hardware abstraction, cash dispensing, auth | queued |
| 15 | Library Management System | Catalog versus physical copies, lending, holds, fines | queued |
| 16 | Deck of Cards and Blackjack | Modelling a domain from scratch, shuffling, hand evaluation | queued |
| 17 | Tic Tac Toe | Board state, win detection, turn management | queued |
| 18 | Chess | Board and pieces, per piece move validation, check detection | backlog |
| 19 | Hotel Management System | Room types, availability search, booking lifecycle, pricing | backlog |
| 20 | Movie Ticket Booking | Seat layout, hold and release, concurrent booking, payment | backlog |
| 21 | Restaurant Management System | Tables, orders, kitchen queue, billing | backlog |
| 22 | Online Shopping System | Catalog, cart, order, payment, shipment | backlog |
| 23 | Amazon Locker | Locker sizing, allocation, expiry, pickup codes | backlog |
| 24 | Airline Management System | Flights, seats, fares, reservations, cancellation rules | backlog |
| 25 | Stock Brokerage System | Order types, matching, portfolio, order book | backlog |
| 26 | Coffee Machine | Ingredient inventory, recipes, dispensing | queued |
| 27 | Stack Overflow | Questions, answers, votes, reputation, badges | backlog |
| 28 | LinkedIn | Profiles, connections, feed, messaging | backlog |
| 29 | Social Network Feed | Follow graph, feed ranking, privacy | backlog |
| 30 | Unix File Search | Filter composition, criteria chaining, directory traversal | queued |
| 31 | Meeting Scheduler | Interval booking, conflict detection, room allocation | queued |
| 32 | Calendar with Recurrence | Recurring events, exceptions, overlap queries | backlog |
| 33 | Car Rental System | Fleet, availability windows, reservations, pricing tiers | backlog |
| 34 | Splitwise | Expense splitting, balance settlement, group debt simplification | queued |
| 35 | Traffic Signal Control | Timed state transitions, intersection coordination | queued |
| 36 | Snake and Ladder | Board rules, dice, player turns | queued |
| 37 | Cab Booking | Driver matching, trip states, fare calculation | backlog |
| 38 | Food Delivery Service | Restaurants, orders, courier assignment, tracking | backlog |
| 39 | Digital Wallet | Balances, transfers, transaction log, limits | queued |
| 40 | Logging Framework | Levels, appenders, formatters, chain of responsibility | queued |
| 41 | Publish Subscribe System | Topics, subscribers, delivery guarantees, backpressure | queued |
| 42 | Task Management System | Projects, tasks, assignment, status transitions | backlog |
| 43 | Online Auction System | Bidding, proxy bids, auction close, notifications | backlog |
| 44 | Course Registration System | Prerequisites, capacity, waitlists, schedule conflicts | backlog |
| 45 | Music Streaming Service | Library, playlists, playback queue, shuffle and repeat | backlog |

## Track C: LeetCode design tag

Implementable and objectively testable, which makes them the easiest to add here. Problem numbers
are LeetCode's.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 46 | 146 LRU Cache | Hash map plus doubly linked list, constant time eviction | shipped |
| 47 | 460 LFU Cache | Frequency buckets, tie breaking by recency | queued |
| 48 | 2043 Simple Bank System | Validation before mutation, transfer atomicity | queued |
| 49 | 1396 Design Underground System | Paired events, running averages by route | queued |
| 50 | 588 Design In-Memory File System | Path parsing, nested dictionaries, recursive listing | queued |

Others in the same tag worth pulling from as the set grows: 155 Min Stack, 208 Implement Trie,
225 Stack using Queues, 232 Queue using Stacks, 295 Find Median from Data Stream, 348 Design Tic Tac
Toe, 355 Design Twitter, 359 Logger Rate Limiter, 380 Insert Delete GetRandom in O(1), 622 Design
Circular Queue, 705 Design HashSet, 706 Design HashMap, 707 Design Linked List, 716 Max Stack,
729 My Calendar I, 731 My Calendar II, 732 My Calendar III, 900 RLE Iterator, 911 Online Election,
981 Time Based Key Value Store, 1146 Snapshot Array, 1603 Design Parking System, 1656 Design an
Ordered Stream, 1670 Design Front Middle Back Queue.

## What the market actually asks new grads

Three things came out of the survey consistently.

**Parking lot and vending machine are the two most reported prompts.** Both appear at the top of
every list surveyed, and both are already shipped here.

**The assessment format matters more than the scenario.** Companies screening with an industry
coding assessment care whether your level 1 survives level 4. That is a design property, not an
algorithms property, which is why the multi-level track exists in this app.

**Relationship modelling is the discriminator.** Beyond the four pillars, interviewers probe
association versus aggregation versus composition, and whether you can turn a written problem into
objects that talk to each other. That is what the Analysis tab in this app measures.

## What is not in this catalog

Distributed system design prompts such as Design Dropbox, Design Spotify, Design Google Maps and
Design Blockchain appear in low level design repositories but are high level design questions in
practice. They are not asked of interns and new grads, they are not testable through a judge, and
they are deliberately excluded.

## Sources

- [awesome-low-level-design (ashishps1)](https://github.com/ashishps1/awesome-low-level-design) - problems grouped by difficulty
- [OOD-Object-Oriented-Design (ycwkatie)](https://github.com/ycwkatie/OOD-Object-Oriented-Design) - high frequency versus low frequency split
- [LLD (kumaransg)](https://github.com/kumaransg/LLD) - machine coding round problems with company attribution
- [low-level-design-primer (prasadgujar)](https://github.com/prasadgujar/low-level-design-primer) - LLD interview resource index
- [LibreSignal (EricZheng0404)](https://github.com/EricZheng0404/LibreSignal) - practice framework confirming the four level structure
- [CodeSignal Industry Coding Framework](https://codesignal.com/resource/industry-coding-framework/) - official description of the assessment format
- [CodeSignal Practice Content Overview](https://support.codesignal.com/hc/en-us/articles/12984563824279-Practice-Content-Overview) - what practice material exists
- [Advice and Preparation for the CodeSignal Industry Coding Framework Test (Josh Roy)](https://medium.com/@thosehippos/advice-preparation-for-codesignal-industry-coding-framework-test-reflections-0260f903ce7f) - candidate write up
- [Cracking the CodeSignal General Coding Framework (Kevin Jin)](https://levelup.gitconnected.com/cracking-the-codesignal-general-coding-framework-fc0cd08c156e) - format comparison
- [Ramp OA 2026 CodeSignal bank system guide](https://oavoservice.com/en/articles/ramp-oa-2026-codesignal-bank-system-guide) - reported scenario content
- [LeetCode Design topic index (walkccc)](https://walkccc.me/LeetCode/topics/system-design/design/) - full design tag problem numbers
- [Grokking the Object Oriented Design Interview](https://www.designgurus.io/course/grokking-the-object-oriented-design-interview) - the classic OOD case study set
- [Top 10 Object-Oriented Design Interview Questions (Educative on DEV)](https://dev.to/educative/top-10-object-oriented-design-interview-questions-19ld) - frequency ranking
- [Object-Oriented Design Problems (Codemia)](https://codemia.io/object-oriented-design) - problem bank
- [Design a Parking Lot (ByteByteGo)](https://bytebytego.com/courses/object-oriented-design-interview/design-a-parking-lot) - canonical treatment of the most asked prompt

## Track D: debugging round

Code you did not write, with bugs planted in it. Three variants are in real use:
Amazon runs snippet sets, five to seven blocks with one logic error each in
twenty minutes; Retool hands over a small repository with failing tests; Stripe
drops you into a real library for forty five minutes. Every variant scores the
same rubric, and it is the process rather than the fix: reproduce first, change
one variable at a time, trace to a root cause.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 1 | Debug: Cart Totals | A repeat add that keeps the old unit price, an off by one boundary in remove that leaves a zero line | shipped |
| 2 | Debug: LRU Eviction | Doubly linked list pointer repair, promotion on read, a degenerate capacity guard | shipped |
| 3 | Debug: Snapshot Ledger | A snapshot that aliases the live list, a restore that leaves the cached balance stale, an except clause wider than its error | shipped |
| 4 | Debug: Task Scheduler | A sift that ignores the right child, a tie-break that ignores insertion order, a double release after cancel, a missing empty guard | shipped |
| 5 | Debug: Booking Overlap | An inclusive comparison where it should be exclusive, an offset applied twice, a cancel that leaves a stale index | queued |
| 6 | Debug: Retry Storm | A retry counter on the class instead of the instance, backoff that never resets, a dedupe set keyed by a mutable object | queued |

## Track E: integration round

A system you do not control, injected by the judge. The basic band is an HTTP
API that paginates, rate limits and sometimes lies. The AI band swaps that for a
language model and the work is the same shape: call it, refuse to trust it,
validate, retry, stay in budget, degrade instead of crash.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 1 | Expiring Token Session | Reusing a token until it expires, renewing on a 401 exactly once, never renewing early | shipped |
| 2 | Structured Extraction | Fenced JSON, trailing commas, field validation, a refusal that stops, a timeout that counts as an attempt | shipped |
| 3 | Webhook Ledger | Duplicate and out of order events, versions, recording an idempotency key only on a final answer, 404 against 5xx | shipped |
| 4 | Paginated Directory | Cursor pagination, retry with Retry-After on a virtual clock, dedupe across pages, a per record cache | shipped |
| 5 | Circuit Breaker | Consecutive failure count, open, half open trial, cooldown on a virtual clock, last good value fallback | shipped |
| 6 | Rate Limited Uploader | A client side copy of the server's token bucket, zero 429s, 503 retries that cost tokens, a hard deadline | shipped |
| 7 | Tool Calling Agent | A loop over judge written tools, the full transcript on every call, unknown and raising tools, a step limit | shipped |
| 8 | Eval Harness | A judge written scorer, pass rate over a case set, catching a regression between two prompt versions inside a token budget | queued |

## Track F: tutorial track

A guided problem where a step is a level: one small requirement at a time, a
short reason before any code is asked for, and an escape hatch that appears
after a few missed runs. The gating is not new, it is the multi-level track's
own. What is new is the two shapes a step can take, a build-up and a fix-up,
and both entries below link out to the unguided problem they are training a
solver toward.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 1 | Tutorial: Attendance Register | Encapsulation across seven guided steps: owning a private list, answering questions about it instead of handing it over, and returning a copy from `roll()` rather than the live list | shipped |
| 2 | Tutorial: Your First Debugging Round | The reproduce, narrow, fix, fix, name sequence over two planted bugs: a lookup in `count()` that was never lowercased to match storage, and a tie-break in `top()` that sorted by count alone instead of a total order | shipped |

## Track G: codebase tasks

A small repository instead of a class: a README with the task, an explorer,
tabbed files and a terminal that runs pytest and Python in the browser. The
work is reading unfamiliar code, finding the right file, and changing it the
way the codebase already does things.

| # | Problem | What it tests | Status |
| --- | --- | --- | --- |
| 1 | Budget Tracker: Monthly Report | Finishing three report functions with the helpers the package already has, and a parser bug fixed at its source | shipped |
| 2 | Library: Late Fees | A service that ignores the clock it was given, a double return, late fees kept in the policy module, a check before a state change | shipped |
| 3 | Checkout: Discount Rules | A pricing engine that stacks discounts in the wrong order on the wrong total, a new rule added as a plugin file, a clear error for bad config | shipped |
