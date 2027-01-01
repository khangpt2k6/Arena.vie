/**
 * Runs after `vite build`. Writes one HTML file per public route into dist,
 * with its own head and the words a crawler or a link preview can read, plus
 * sitemap.xml, robots.txt, 404.html and app.html, the bare shell vercel.json
 * sends the private routes to.
 *
 * SITE_URL is the address canonical links and previews carry.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { MERGED_INTO, problems } from '../src/problems'
import { isFreeProblem } from '../src/problems/shared'
import { COMPANY_TAGS } from '../src/data/companyTags'
import { LOOPS } from '../src/data/loops'
import { PUBLIC_PAGES, titleFor } from '../src/lib/pageMeta'
import type { Problem, ProblemKind } from '../src/problems/types'

const DIST = process.env.DIST ?? join(import.meta.dirname, '..', 'dist')
const SITE = (process.env.SITE_URL ?? 'https://arenaofoop.vercel.app').replace(/\/$/, '')
const SSR = process.env.SSR ?? join(import.meta.dirname, '..', 'dist-ssr', 'entry-prerender.js')
const template = readFileSync(join(DIST, 'index.html'), 'utf-8')
type Entry = { file: string; imports?: string[]; css?: string[] }
const manifest = JSON.parse(readFileSync(join(DIST, '.vite', 'manifest.json'), 'utf-8')) as Record<string, Entry>

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cut = (text: string, max = 155) => (text.length <= max ? text : text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[,;:.]$/, '') + '...')

const shell = Object.keys(manifest).find((key) => /^_AppShell-.*\.js$|^src\/AppShell/.test(key))!
/** The scripts a page needs and their stylesheets, which the browser would otherwise hear about one after another. */
function chunks(keys: string[]): string[] {
  const seen = new Set<string>()
  const walk = (key: string) => {
    if (seen.has(key) || key === 'index.html' || !manifest[key]) return
    seen.add(key)
    manifest[key].imports?.forEach(walk)
  }
  keys.forEach(walk)
  const scripts = [...seen].map((key) => manifest[key].file)
  const styles = new Set([...seen].flatMap((key) => manifest[key].css ?? []))
  for (const file of manifest['index.html'].css ?? []) styles.delete(file)
  if (scripts.some((file) => !file.endsWith('.js'))) throw new Error(`Not a script: ${scripts.filter((file) => !file.endsWith('.js'))}`)
  return [...scripts, ...styles].map((file) => '/' + file)
}

const tag = (pattern: RegExp) => template.match(pattern)?.[1].replace(/&amp;/g, '&') ?? ''
const landing = { title: tag(/<title>([^<]*)<\/title>/), description: tag(/<meta name="description" content="([^"]*)"/) }

interface Page { path: string; title: string; description: string; body: string; preload: string[]; jsonLd?: object; image?: string; noindex?: boolean }

function render(page: Page): string {
  const url = SITE + page.path
  const image = `${SITE}${page.image ?? '/og/arena.png'}`
  const head = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Arena.vie" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(page.noindex ? ['<meta name="robots" content="noindex" />'] : []),
    ...(page.jsonLd ? [`<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`] : []),
    ...page.preload.map((href) => `<link rel="${href.endsWith('.js') ? 'modulepreload' : 'preload" as="style" fetchpriority="low'}" crossorigin href="${href}" />`),
  ].join('\n    ')
  const bare = template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta (?:name="(?:description|twitter:[a-z]+)"|property="og:[a-z:_]+")[^>]*>\s*/g, '')
    .replace(/<!-- Link previews[\s\S]*?-->\s*/, '')
  if (/og:|twitter:|<title>/.test(bare)) throw new Error('index.html has a head tag this script does not know')
  return bare.replace('</head>', () => `  ${head}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root"${page.path === '/' ? ' data-page="landing"' : ''}>${page.body}</div>`)
}

const PAGE_OF: Record<ProblemKind, string> = {
  code: 'src/pages/ProblemPage.tsx', workspace: 'src/components/codebase/CodebasePage.tsx', review: 'src/components/review/ReviewPage.tsx',
  design: 'src/components/design/SystemDesignPage.tsx', quiz: 'src/components/quiz/QuizPage.tsx',
}
const kindOf = (p: Problem): ProblemKind => (p.workspace ? 'workspace' : p.review ? 'review' : p.quiz ? 'quiz' : p.systemDesign ? 'design' : 'code')
const loaders = new Map([...readFileSync(join(import.meta.dirname, '..', 'src', 'problems', 'loaders.gen.ts'), 'utf-8').matchAll(/^ {2}'([^']+)': \(\) => import\('\.\/([^']+)'\)/gm)].map((m) => [m[1], `src/problems/${m[2]}.ts`]))

const pages: Page[] = problems.map((p) => {
  const free = isFreeProblem(p)
  const first = p.levels[0]?.statement ?? ''
  const words = free ? `${p.description}${first}` : ''
  return {
    path: `/problem/${p.slug}`,
    title: titleFor(`/problem/${p.slug}`),
    description: cut(p.summary),
    body: `<main class="prose-problem mx-auto max-w-3xl px-4 py-10"><h1 class="text-2xl font-semibold text-ink">${esc(p.title)}</h1><p>${esc(p.summary)}</p><p>${esc([p.difficulty, `${p.budgetMinutes} minutes`, ...p.topics].join(', '))}</p>${words}</main>`,
    preload: chunks([shell, 'src/pages/ProblemRoute.tsx', PAGE_OF[kindOf(p)], loaders.get(p.slug)!]),
    jsonLd: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Problems', item: `${SITE}/problems` }, { '@type': 'ListItem', position: 2, name: p.title }] },
  }
})
const list = `<main class="mx-auto max-w-5xl px-4 py-10"><h1>Interview problems</h1><ul>${problems.map((p) => `<li><a href="/problem/${p.slug}">${esc(p.title)}</a></li>`).join('')}</ul></main>`
/** The page component behind each public address, so its chunks can be preloaded. */
const MODULE_OF: Record<string, string> = {
  '/problems': 'ProblemListPage',
  '/queue': 'QueuePage',
  '/loops': 'LoopsPage',
  '/agents': 'AgentsPage',
  '/replay/sample': 'ReplayPage',
  '/interview': 'InterviewLobbyPage',
  '/roadmap': 'RoadmapPage',
  '/leaderboard': 'LeaderboardPage',
  '/companies': 'CompaniesPage',
  '/vip': 'VipPage',
  '/guide': 'InterviewGuidePage',
  '/privacy': 'LegalPage',
  '/terms': 'LegalPage',
}
for (const [path, { title, description, image }] of Object.entries(PUBLIC_PAGES)) {
  const module = `src/pages/${MODULE_OF[path]}.tsx`
  if (!manifest[module]) throw new Error(`${path}: no chunk for ${module}. Add the page to MODULE_OF.`)
  const links = path === '/loops' ? `<ul>${LOOPS.map(({ company, gist }) => `<li><a href="/loop/${company}">${esc(COMPANY_TAGS[company].name)}</a>: ${esc(gist)}</li>`).join('')}</ul>` : ''
  const words = `<main class="mx-auto max-w-3xl px-4 py-10"><h1>${esc(title.split(' | ')[0])}</h1><p>${esc(description)}</p>${links}</main>`
  pages.push({ path, title, description, body: path === '/problems' ? list : words, preload: chunks([shell, module]), image })
}
const titleOf = new Map(problems.map((p) => [p.slug, p.title]))
for (const { company, role, gist, rounds, sources } of LOOPS) {
  const path = `/loop/${company}`
  const round = ({ name, what, practice, ask }: (typeof rounds)[number], at: number) =>
    `<h2>${at + 1}. ${esc(name)}</h2><p>${esc(what)}</p><ul>${[...(ask ?? []).map(esc), ...practice.map((slug) => `<a href="/problem/${slug}">${esc(titleOf.get(slug)!)}</a>`)].map((item) => `<li>${item}</li>`).join('')}</ul>`
  pages.push({
    path, title: titleFor(path), description: cut(gist),
    body: `<main class="mx-auto max-w-3xl px-4 py-10"><h1>${esc(COMPANY_TAGS[company].name)} interview loop</h1><p>${esc(role)}. ${esc(gist)}</p>${rounds.map(round).join('')}<h2>Sources</h2><ul>${sources.map(({ label, url }) => `<li><a href="${esc(url)}" rel="noreferrer">${esc(label)}</a></li>`).join('')}</ul></main>`,
    preload: chunks([shell, 'src/pages/LoopPage.tsx']),
    jsonLd: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Interview loops', item: `${SITE}/loops` }, { '@type': 'ListItem', position: 2, name: COMPANY_TAGS[company].name }] },
  })
}
// The round itself is in the link's hash, which never reaches a server, so every shared round has the same preview.
pages.push({
  path: '/replay/shared', title: 'Somebody sent you their AI round | Arena.vie', noindex: true, body: '', image: '/og/review.png',
  description: 'Every accept and every reject, checked by running the tests both ways. It is graded again in your browser.',
  preload: chunks([shell, 'src/pages/ReplayPage.tsx']),
})

const { landingHtml } = (await import(pathToFileURL(SSR).href)) as { landingHtml: () => string }
pages.push({ path: '/', ...landing, body: landingHtml(), preload: [] })

const policyFile = readFileSync(process.env.VERCEL_JSON ?? join(import.meta.dirname, '..', 'vercel.json'), 'utf-8')
const vercel = JSON.parse(policyFile) as { redirects?: { source: string; destination: string }[] }

// The content security policy lists the inline scripts of index.html by hash. A browser reads line ends as \n.
for (const [, script] of template.replace(/\r\n/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const hash = `'sha256-${createHash('sha256').update(script).digest('base64')}'`
  if (!policyFile.includes(hash)) throw new Error(`vercel.json: the policy blocks an inline script of index.html. Add ${hash} to script-src:\n${script.trim().slice(0, 200)}`)
}

// A merged problem has no page of its own, so its old address has to redirect.
for (const [from, to] of Object.entries(MERGED_INTO))
  if (!vercel.redirects?.some((rule) => rule.source === `/problem/${from}` && rule.destination === `/problem/${to}`)) throw new Error(`vercel.json: no redirect from /problem/${from} to /problem/${to}`)

const started = Date.now()
let bytes = 0
const seenTitles = new Map<string, string>(), seenWords = new Map<string, string>()
for (const page of pages) {
  const html = render(page)
  const file = join(DIST, page.path, 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  bytes += Buffer.byteLength(html)
  for (const [map, value] of [[seenTitles, page.title], [seenWords, page.description]] as const) { if (map.has(value)) console.log('duplicate:', value, page.path, map.get(value)); map.set(value, page.path) }
}
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => p.path).map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
const shellPage = template.replace(/<meta property="og:image"[\s\S]*?>\s*/, '').replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>')
writeFileSync(join(DIST, 'app.html'), shellPage)
writeFileSync(join(DIST, '404.html'), shellPage)
const long = pages.filter((p) => p.title.length > 60).length
console.log(`${pages.length} pages, ${(bytes / 1e6).toFixed(2)} MB, written in ${Date.now() - started} ms; full text on ${problems.filter(isFreeProblem).length}, summary only on ${problems.filter((p) => !isFreeProblem(p)).length}; titles over 60 characters: ${long}; merged slugs to redirect: ${Object.keys(MERGED_INTO).length}`)
// Only this script reads the manifest, so it does not ship.
rmSync(join(DIST, '.vite'), { recursive: true, force: true })
