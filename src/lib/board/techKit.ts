import type { SimpleIcon } from 'simple-icons'
import {
  siApacheairflow,
  siApachecassandra,
  siApachekafka,
  siApachepulsar,
  siApachespark,
  siAuth0,
  siClickhouse,
  siCloudflare,
  siCockroachlabs,
  siConsul,
  siDatadog,
  siDocker,
  siElasticsearch,
  siEtcd,
  siFastly,
  siFirebase,
  siGo,
  siGooglecloudstorage,
  siGrafana,
  siGraphql,
  siKong,
  siKubernetes,
  siMariadb,
  siMinio,
  siMongodb,
  siMysql,
  siNeo4j,
  siNginx,
  siNodedotjs,
  siOkta,
  siOpensearch,
  siPostgresql,
  siPrometheus,
  siPython,
  siRabbitmq,
  siRedis,
  siScylladb,
  siSentry,
  siSnowflake,
  siSocketdotio,
  siSqlite,
  siStripe,
  siSupabase,
  siTimescale,
  siUpstash,
  siWebrtc,
} from 'simple-icons'

/**
 * The system design parts the board knows by name.
 *
 * Typing one of these words into a free text box on the board turns it into
 * the part: a box with the glyph or the official logo and the name. The same
 * list feeds the Add component menu, so a part can be found either way.
 *
 * Logos come from Simple Icons. The icons are CC0, but the marks belong to
 * their brands, so they are only ever used to name the technology and are
 * drawn as shipped, in their own brand colour. AWS and Azure asked Simple
 * Icons to remove their marks, so those services fall back to the generic
 * glyph for what they are, with their own name on the box.
 *
 * Nothing here is sent over the wire. A board element only carries the file
 * id, and every seat draws the picture from its own copy of this module, so a
 * logo costs no bandwidth and no storage however many times it is used.
 */

export type PartKind =
  | 'client'
  | 'service'
  | 'gateway'
  | 'balancer'
  | 'database'
  | 'cache'
  | 'queue'
  | 'storage'
  | 'cdn'
  | 'search'
  | 'dns'
  | 'worker'
  | 'function'
  | 'container'
  | 'monitor'
  | 'auth'
  | 'realtime'

export interface Part {
  id: string
  label: string
  kind: PartKind
  /** Lower case. Matched against the whole text box, so "redis" and not "use redis". */
  aliases: string[]
  icon?: SimpleIcon
}

export const KIND_LABEL: Record<PartKind, string> = {
  client: 'Clients',
  service: 'Services',
  gateway: 'Edge',
  balancer: 'Edge',
  cdn: 'Edge',
  dns: 'Edge',
  database: 'Databases',
  cache: 'Caches',
  queue: 'Queues and streams',
  storage: 'Storage',
  search: 'Search',
  worker: 'Compute',
  function: 'Compute',
  container: 'Compute',
  monitor: 'Observability',
  auth: 'Identity',
  realtime: 'Realtime',
}

/** One part per concept, then the named technologies that are that concept. */
export const PARTS: Part[] = [
  // Generic building blocks, the words people say first.
  { id: 'client', label: 'Client', kind: 'client', aliases: ['client', 'user', 'users', 'browser', 'web', 'web app', 'frontend', 'mobile', 'mobile app', 'app'] },
  { id: 'service', label: 'Service', kind: 'service', aliases: ['service', 'server', 'api', 'api server', 'backend', 'app server', 'web server', 'microservice', 'svc'] },
  { id: 'gateway', label: 'API gateway', kind: 'gateway', aliases: ['api gateway', 'gateway', 'apigw', 'api gw', 'aws api gateway'] },
  { id: 'balancer', label: 'Load balancer', kind: 'balancer', aliases: ['load balancer', 'lb', 'balancer', 'alb', 'elb', 'nlb', 'reverse proxy', 'proxy'] },
  { id: 'database', label: 'Database', kind: 'database', aliases: ['database', 'db', 'sql', 'rdbms', 'relational db', 'primary db', 'replica', 'read replica', 'rds', 'aurora'] },
  { id: 'nosql', label: 'NoSQL store', kind: 'database', aliases: ['nosql', 'kv store', 'key value store', 'key-value store', 'dynamodb', 'dynamo', 'document store'] },
  { id: 'cache', label: 'Cache', kind: 'cache', aliases: ['cache', 'memory', 'in-memory', 'in memory', 'in-memory cache', 'memcached', 'elasticache', 'valkey'] },
  { id: 'queue', label: 'Message queue', kind: 'queue', aliases: ['queue', 'mq', 'message queue', 'sqs', 'pubsub', 'pub/sub', 'pub sub', 'sns', 'event bus', 'stream', 'broker'] },
  { id: 'storage', label: 'Object storage', kind: 'storage', aliases: ['object storage', 'blob', 'blob storage', 'blob store', 's3', 'bucket', 'file storage', 'files'] },
  { id: 'cdn', label: 'CDN', kind: 'cdn', aliases: ['cdn', 'edge', 'cloudfront', 'edge cache'] },
  { id: 'dns', label: 'DNS', kind: 'dns', aliases: ['dns', 'route53', 'route 53'] },
  { id: 'search', label: 'Search index', kind: 'search', aliases: ['search', 'search index', 'index', 'full text search'] },
  { id: 'worker', label: 'Worker', kind: 'worker', aliases: ['worker', 'workers', 'consumer', 'job', 'jobs', 'cron', 'scheduler', 'batch'] },
  { id: 'function', label: 'Function', kind: 'function', aliases: ['function', 'lambda', 'serverless', 'faas', 'cloud function', 'aws lambda'] },
  { id: 'monitor', label: 'Monitoring', kind: 'monitor', aliases: ['monitoring', 'metrics', 'logs', 'logging', 'observability', 'alerting', 'tracing'] },
  { id: 'auth', label: 'Auth', kind: 'auth', aliases: ['auth', 'authentication', 'identity', 'idp', 'sso', 'oauth', 'cognito'] },
  { id: 'realtime', label: 'WebSocket', kind: 'realtime', aliases: ['websocket', 'websockets', 'ws', 'realtime', 'real-time', 'sse', 'long polling', 'push'] },
  { id: 'container', label: 'Container', kind: 'container', aliases: ['container', 'containers', 'pod', 'vm', 'instance', 'ec2', 'node', 'host'] },

  // Named technologies, with their marks.
  { id: 'redis', label: 'Redis', kind: 'cache', aliases: ['redis'], icon: siRedis },
  { id: 'upstash', label: 'Upstash', kind: 'cache', aliases: ['upstash'], icon: siUpstash },
  { id: 'postgres', label: 'PostgreSQL', kind: 'database', aliases: ['postgres', 'postgresql', 'pg', 'psql'], icon: siPostgresql },
  { id: 'mysql', label: 'MySQL', kind: 'database', aliases: ['mysql'], icon: siMysql },
  { id: 'mariadb', label: 'MariaDB', kind: 'database', aliases: ['mariadb'], icon: siMariadb },
  { id: 'sqlite', label: 'SQLite', kind: 'database', aliases: ['sqlite'], icon: siSqlite },
  { id: 'cockroach', label: 'CockroachDB', kind: 'database', aliases: ['cockroachdb', 'cockroach'], icon: siCockroachlabs },
  { id: 'mongodb', label: 'MongoDB', kind: 'database', aliases: ['mongodb', 'mongo'], icon: siMongodb },
  { id: 'cassandra', label: 'Cassandra', kind: 'database', aliases: ['cassandra', 'apache cassandra'], icon: siApachecassandra },
  { id: 'scylla', label: 'ScyllaDB', kind: 'database', aliases: ['scylladb', 'scylla'], icon: siScylladb },
  { id: 'neo4j', label: 'Neo4j', kind: 'database', aliases: ['neo4j', 'graph db', 'graph database'], icon: siNeo4j },
  { id: 'timescale', label: 'TimescaleDB', kind: 'database', aliases: ['timescaledb', 'timescale', 'tsdb', 'time series db'], icon: siTimescale },
  { id: 'clickhouse', label: 'ClickHouse', kind: 'database', aliases: ['clickhouse', 'olap'], icon: siClickhouse },
  { id: 'snowflake', label: 'Snowflake', kind: 'database', aliases: ['snowflake', 'warehouse', 'data warehouse'], icon: siSnowflake },
  { id: 'supabase', label: 'Supabase', kind: 'database', aliases: ['supabase'], icon: siSupabase },
  { id: 'firebase', label: 'Firebase', kind: 'database', aliases: ['firebase', 'firestore'], icon: siFirebase },
  { id: 'etcd', label: 'etcd', kind: 'database', aliases: ['etcd'], icon: siEtcd },
  { id: 'kafka', label: 'Kafka', kind: 'queue', aliases: ['kafka', 'apache kafka'], icon: siApachekafka },
  { id: 'rabbitmq', label: 'RabbitMQ', kind: 'queue', aliases: ['rabbitmq', 'rabbit'], icon: siRabbitmq },
  { id: 'pulsar', label: 'Pulsar', kind: 'queue', aliases: ['pulsar', 'apache pulsar'], icon: siApachepulsar },
  { id: 'gcs', label: 'Cloud Storage', kind: 'storage', aliases: ['gcs', 'google cloud storage'], icon: siGooglecloudstorage },
  { id: 'minio', label: 'MinIO', kind: 'storage', aliases: ['minio'], icon: siMinio },
  { id: 'cloudflare', label: 'Cloudflare', kind: 'cdn', aliases: ['cloudflare'], icon: siCloudflare },
  { id: 'fastly', label: 'Fastly', kind: 'cdn', aliases: ['fastly'], icon: siFastly },
  { id: 'nginx', label: 'Nginx', kind: 'balancer', aliases: ['nginx'], icon: siNginx },
  { id: 'kong', label: 'Kong', kind: 'gateway', aliases: ['kong'], icon: siKong },
  { id: 'elasticsearch', label: 'Elasticsearch', kind: 'search', aliases: ['elasticsearch', 'elastic', 'es'], icon: siElasticsearch },
  { id: 'opensearch', label: 'OpenSearch', kind: 'search', aliases: ['opensearch'], icon: siOpensearch },
  { id: 'spark', label: 'Spark', kind: 'worker', aliases: ['spark', 'apache spark'], icon: siApachespark },
  { id: 'airflow', label: 'Airflow', kind: 'worker', aliases: ['airflow', 'apache airflow'], icon: siApacheairflow },
  { id: 'docker', label: 'Docker', kind: 'container', aliases: ['docker'], icon: siDocker },
  { id: 'kubernetes', label: 'Kubernetes', kind: 'container', aliases: ['kubernetes', 'k8s', 'kube'], icon: siKubernetes },
  { id: 'consul', label: 'Consul', kind: 'service', aliases: ['consul', 'service discovery', 'service registry'], icon: siConsul },
  { id: 'node', label: 'Node.js', kind: 'service', aliases: ['node.js', 'nodejs'], icon: siNodedotjs },
  { id: 'python', label: 'Python', kind: 'service', aliases: ['python'], icon: siPython },
  { id: 'go', label: 'Go', kind: 'service', aliases: ['go', 'golang'], icon: siGo },
  { id: 'graphql', label: 'GraphQL', kind: 'gateway', aliases: ['graphql'], icon: siGraphql },
  { id: 'socketio', label: 'Socket.IO', kind: 'realtime', aliases: ['socket.io', 'socketio'], icon: siSocketdotio },
  { id: 'webrtc', label: 'WebRTC', kind: 'realtime', aliases: ['webrtc'], icon: siWebrtc },
  { id: 'prometheus', label: 'Prometheus', kind: 'monitor', aliases: ['prometheus'], icon: siPrometheus },
  { id: 'grafana', label: 'Grafana', kind: 'monitor', aliases: ['grafana'], icon: siGrafana },
  { id: 'datadog', label: 'Datadog', kind: 'monitor', aliases: ['datadog'], icon: siDatadog },
  { id: 'sentry', label: 'Sentry', kind: 'monitor', aliases: ['sentry'], icon: siSentry },
  { id: 'auth0', label: 'Auth0', kind: 'auth', aliases: ['auth0'], icon: siAuth0 },
  { id: 'okta', label: 'Okta', kind: 'auth', aliases: ['okta'], icon: siOkta },
  { id: 'stripe', label: 'Stripe', kind: 'service', aliases: ['stripe', 'payments', 'payment provider'], icon: siStripe },
]

/** Glyphs for the generic kinds, drawn on a 24 unit grid in one mid grey that reads on both themes. */
const GLYPH_INK = '#5f6b66'
const GLYPHS: Record<PartKind, string> = {
  client: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  service: '<rect x="4" y="3.5" width="16" height="7" rx="1.5"/><rect x="4" y="13.5" width="16" height="7" rx="1.5"/><path d="M7.5 7h.01M7.5 17h.01"/>',
  gateway: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  balancer: '<circle cx="12" cy="5" r="2"/><path d="M12 7v4M12 11l-6 5M12 11l6 5M12 11v5"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  cache: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M7 6V3.5M11 6V3.5M15 6V3.5M7 20.5V18M11 20.5V18M15 20.5V18"/><path d="M13 9l-2.5 3.5h3L11 16"/>',
  queue: '<rect x="2.5" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="16.5" y="8" width="5" height="8" rx="1"/>',
  storage: '<path d="M4 6h16l-1.8 13.2a1.5 1.5 0 0 1-1.5 1.3H7.3a1.5 1.5 0 0 1-1.5-1.3L4 6Z"/><ellipse cx="12" cy="6" rx="8" ry="2"/>',
  cdn: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
  dns: '<path d="M12 3v18"/><path d="M5 6h10l3 2.5-3 2.5H5zM19 13H9l-3 2.5L9 18h10z"/>',
  worker: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>',
  function: '<path d="M8 4c3 0 3.5 2 4.5 6l2 8c.5 1.6 1.4 2 3 2"/><path d="M12.6 10.6 7 20"/>',
  container: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  monitor: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="m6.5 15 3.5-4 3 2.5 4.5-5.5"/>',
  auth: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  realtime: '<path d="M13 3 6 13.5h5L10 21l7-10.5h-5z"/>',
}

function glyphSvg(kind: PartKind): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${GLYPH_INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[kind]}</svg>`
}

function logoSvg(icon: SimpleIcon): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`
}

function toDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`
}

/** The board file id a part's picture is stored under. Stable, so every seat resolves it the same way. */
export function partFileId(part: Part): string {
  return part.icon ? `kit-logo-${part.id}` : `kit-glyph-${part.kind}`
}

/** Every picture the kit can put on the board, keyed by file id. */
export function partFiles(): { id: string; dataURL: string }[] {
  const seen = new Map<string, string>()
  for (const part of PARTS) {
    const id = partFileId(part)
    if (seen.has(id)) continue
    seen.set(id, toDataUrl(part.icon ? logoSvg(part.icon) : glyphSvg(part.kind)))
  }
  return [...seen].map(([id, dataURL]) => ({ id, dataURL }))
}

const BY_ALIAS = new Map<string, Part>()
for (const part of PARTS) {
  for (const alias of [part.label.toLowerCase(), ...part.aliases]) {
    // A named technology wins over a generic alias that happens to share it.
    if (!BY_ALIAS.has(alias) || part.icon) BY_ALIAS.set(alias, part)
  }
}

/** The part a whole text box names, or nothing. */
export function partForText(text: string): Part | undefined {
  const key = text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?,;:]+$/, '')
  return key ? BY_ALIAS.get(key) : undefined
}
