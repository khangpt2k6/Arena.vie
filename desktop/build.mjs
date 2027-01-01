// Everything the app carries, into desktop/app: the site, Python for it, and
// the two files that run around it.
//
//   node desktop/build.mjs [--keep-site]
import { chmod, cp, mkdir, readFile, readdir, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { build as buildSite } from 'vite'
import { cardAsText } from '../scripts/mcp-bundle.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = dirname(HERE)
const APP = join(HERE, 'app')
const SITE = join(APP, 'site')
const keep = process.argv.includes('--keep-site')
const packageAt = (name) => dirname(createRequire(import.meta.url).resolve(`${name}/package.json`))

if (!keep) {
  // What is in the folder and not the folder, which may be a link to a faster disk.
  await mkdir(APP, { recursive: true })
  for (const entry of await readdir(APP)) await rm(join(APP, entry), { recursive: true, force: true })
  await buildSite({ root: ROOT, mode: 'production', logLevel: 'warn', define: { 'import.meta.env.VITE_PYTHON': '"/python/"', 'import.meta.env.VITE_TESTS': '"/tests"' }, build: { outDir: SITE, emptyOutDir: true } })
  // What only the public pages show.
  await rm(join(SITE, 'og'), { recursive: true, force: true })
  for (const clip of await readdir(join(SITE, 'landing'))) if (!clip.startsWith('chat-card')) await rm(join(SITE, 'landing', clip))
  const python = packageAt('pyodide')
  await mkdir(join(SITE, 'python'), { recursive: true })
  for (const file of ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) await cp(join(python, file), join(SITE, 'python', file))
  // The test cases, under the names they are published with.
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/problems/tests.manifest.json'), 'utf-8'))
  await mkdir(join(SITE, 'tests'), { recursive: true })
  for (const [name, version] of Object.entries(files)) await cp(join(ROOT, '.problem-tests', `${name}.tests.json`), join(SITE, 'tests', `${name}.${version}.json`))
}

const { headers } = JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf-8'))
const policy = headers[0].headers.find(({ key }) => key === 'Content-Security-Policy').value
const shared = { absWorkingDir: ROOT, bundle: true, platform: 'node', format: 'cjs', target: 'node24', logLevel: 'warning', external: ['electron', 'node-pty'] }
await build({
  ...shared,
  entryPoints: ['desktop/src/main.ts'],
  outfile: join(APP, 'main.cjs'),
  plugins: [cardAsText],
  loader: { '.png': 'dataurl' },
  define: { POLICY: JSON.stringify(policy), 'import.meta.url': '__filename', 'import.meta.main': 'false' },
})
await build({ ...shared, entryPoints: ['desktop/src/preload.ts'], outfile: join(APP, 'preload.cjs') })
// It comes out of the package without the right to run, and then no terminal opens on a Mac.
for (const arch of ['arm64', 'x64']) await chmod(join(packageAt('node-pty'), 'prebuilds', `darwin-${arch}`, 'spawn-helper'), 0o755)
console.log(`The app is in ${APP}`)
