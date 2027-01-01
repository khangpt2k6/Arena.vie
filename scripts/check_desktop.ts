/**
 * The parts of the desktop app that decide what a link or an answer from
 * outside may do, and that the app, its installers and the site agree on names.
 *
 *   npm run check-desktop
 */
import { readFileSync } from 'node:fs'
import { appLink, pathIn } from '../src/lib/desktop'
import { SYSTEM_NAME, isNewer, newest, readRelease, systemHere } from '../src/lib/release'
import type { System } from '../src/lib/release'
import { ROUND_TOOLS } from '../server/mcp/round'

let failures = 0
let checks = 0
function check(what: string, good: boolean, more: unknown = ''): void {
  checks += 1
  if (good) return
  failures += 1
  console.error(`FAIL ${what}`, more)
}
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8')

// ---- links that open the app

for (const path of ['/problems', '/problem/ai-ride-fares?agent=own', '/loop/rippling', '/interview/join/ABC234#x']) check(`a link to ${path} comes back as it went in`, pathIn(appLink(path)) === path, pathIn(appLink(path)))
for (const code of ['signed-in?code=abc', 'signed-in/?code=abc']) check(`${code} finishes a sign in`, pathIn(`arena-vie://${code}`) === '/signed-in?code=abc')
for (const bad of ['arena-vie://open', 'arena-vie://open/', 'arena-vie://open//evil.example', 'arena-vie://open/\\evil.example', 'arena-vie://open/signed-in?code=abc', 'arena-vie://javascript:alert(1)', 'https://arenaofoop.vercel.app/problems', 'xarena-vie://open/problems', ''])
  check(`${bad || 'nothing'} leads nowhere`, pathIn(bad) === null, pathIn(bad))

// ---- releases

interface Target {
  target: { target: string; arch: string[] }[]
}
const app = JSON.parse(read('desktop/package.json')) as { version: string; build: { artifactName: string; protocols: { schemes: string[] }[] } & Record<'win' | 'mac' | 'linux', Target> }
/** The names electron-builder gives the installers, the way it fills in its own pattern. */
const built = (['win', 'mac', 'linux'] as const).flatMap((os) =>
  app.build[os].target.flatMap(({ target, arch }) =>
    arch.map((chip) =>
      app.build.artifactName
        .replace('${os}', os)
        .replace('${arch}', target === 'AppImage' && chip === 'x64' ? 'x86_64' : chip)
        .replace('${ext}', { nsis: 'exe', dmg: 'dmg', AppImage: 'AppImage' }[target] ?? target),
    ),
  ),
)
const answer = (tag: string, names = built) => ({
  tag_name: tag,
  html_url: `https://github.com/khangpt2k6/Arena.vie/releases/tag/${tag}`,
  assets: names.map((name) => ({ name, size: 135_295_220, browser_download_url: `https://github.com/khangpt2k6/Arena.vie/releases/download/${tag}/${name}` })),
})
const release = readRelease(answer(`desktop-v${app.version}`))
check('the site finds every installer that is built', release?.files.length === built.length && built.length === Object.keys(SYSTEM_NAME).length, { built, found: release?.files })
check('a release has its version', release?.version === app.version)
check('and its size', release?.files[0].megabytes === 135)
check('one installer is enough', readRelease(answer('desktop-v1.2.3', [built[0]]))?.files.length === 1)
for (const [what, body] of [['another tag', answer('v1.0.0')], ['a beta', answer('desktop-v1.0.0-beta')], ['no installers', answer('desktop-v1.0.0', ['notes.txt'])], ['an error', { message: 'Not Found' }], ['nothing', null], ['another page', { ...answer('desktop-v1.0.0'), html_url: 'javascript:alert(1)' }]] as const)
  check(`${what} is not a release of the app`, readRelease(body) === null)
const elsewhere = answer('desktop-v1.0.0')
elsewhere.assets[0].browser_download_url = 'https://example.com/arena.exe'
check('a file from elsewhere is left out', readRelease(elsewhere)?.files.length === built.length - 1)

check('the newest of the app, whatever else is tagged and in whatever order', newest([answer('v9.0.0'), answer('desktop-v0.9.0'), answer('desktop-v0.10.0'), answer('desktop-v0.2.0')])?.version === '0.10.0')
check('no release yet', newest([]) === null && newest({ message: 'Not Found' }) === null)

for (const [a, b, newer] of [['0.2.0', '0.1.9', true], ['0.10.0', '0.9.0', true], ['1.0.0', '0.99.99', true], ['0.1.0', '0.1.0', false], ['0.1.9', '0.2.0', false]] as const) check(`${a} against ${b}`, isNewer(a, b) === newer)

const AGENTS: [string, System | null][] = [
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0.0.0', 'windows'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/19.0 Safari/605.1.15', 'mac'],
  ['Mozilla/5.0 (X11; Linux x86_64) Chrome/150.0.0.0', 'linux'],
  ['Mozilla/5.0 (Linux; Android 16; K) Chrome/150.0.0.0 Mobile Safari/537.36', null],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile/15E148', null],
]
for (const [agent, system] of AGENTS) check(`${agent.slice(12, 45)} is ${system}`, systemHere(agent) === system)

// ---- names two files have to agree on

check('the installers register the scheme the links use', appLink('/x').startsWith(`${app.build.protocols[0].schemes[0]}://`))
check('the site answers where a sign in from the app comes out', /\(([\w|-]+)\)\/:path\*/.exec(read('vercel.json'))?.[1].split('|').includes('signed-in') === true)
const server = read('server/mcp/round.ts')
const registered = [...server.matchAll(/registerTool\(\s*'(\w+)'/g)].map(([, name]) => name)
check('every tool of a round may be used without a second question', registered.length > 0 && registered.join() === ROUND_TOOLS.join(), { registered, ROUND_TOOLS })
const site = read('desktop/src/site.ts')
const main = read('desktop/src/main.ts')
check('the window only trusts the app itself', main.includes('sandbox: true') && main.includes('contextIsolation: true') && main.includes('nodeIntegration: false') && site.includes("headers.get('x-arena') !== '1'"))

console.log(failures ? `${failures} of ${checks} checks failed` : `Desktop: ${checks} checks pass`)
process.exit(failures ? 1 : 0)
