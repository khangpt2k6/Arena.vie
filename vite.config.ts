import { execFile } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { localTests } from './scripts/local-tests.mjs'
import { BUNDLE, nodeHandler } from './scripts/mcp-bundle.mjs'

/** Lets `npm run dev` judge a suite that is edited here and not published yet. */
const unpublishedTests: Plugin = {
  name: 'unpublished-tests',
  configureServer(server) {
    server.middlewares.use('/__problem-tests/', async (request, response) => {
      const text = await localTests(request.originalUrl?.split('/').pop() ?? '', { editedOnly: true })
      response.statusCode = text ? 200 : 204
      response.end(text ?? undefined)
    })
  },
}

/** Answers /mcp on the dev server with the same bundle production runs, so an agent can join a round on localhost. */
const mcpHere: Plugin = {
  name: 'mcp-here',
  configureServer(server) {
    let handler: Promise<ReturnType<typeof nodeHandler>> | null = null
    // In a process of its own, because in this one everything is built for development.
    const bundled = async () => {
      await promisify(execFile)(process.execPath, ['scripts/mcp-bundle.mjs'], { cwd: server.config.root })
      const fresh = await import(`${pathToFileURL(BUNDLE).href}?${Date.now()}`)
      return nodeHandler(fresh.default.fetch)
    }
    server.watcher.on('change', (file) => {
      if (/[\\/](server[\\/]mcp|src)[\\/]/.test(file)) handler = null
    })
    server.middlewares.use('/mcp', async (request, response, next) => {
      try {
        await (await (handler ??= bundled()))(request, response)
      } catch (error) {
        handler = null
        next(error)
      }
    })
  },
}

/** The app reads problems through src/problems/catalog.ts. One import of the registry would put all of it back in a chunk. */
const registryStaysOut: Plugin = {
  name: 'registry-stays-out',
  apply: 'build',
  generateBundle(_options, bundle) {
    for (const [file, chunk] of Object.entries(bundle)) {
      if (chunk.type !== 'chunk') continue
      if (Object.keys(chunk.modules).some((id) => id.replaceAll('\\', '/').endsWith('/src/problems/index.ts')))
        this.error(`${file} carries src/problems/index.ts, every problem in one chunk. Import problems/catalog instead.`)
    }
  },
}

/** The server build renders the landing page and nothing else, so it does without the app behind it. */
const landingOnly: Plugin = {
  name: 'landing-only',
  enforce: 'pre',
  apply: (_config, { isSsrBuild }) => isSsrBuild === true,
  load(id) {
    if (id.replaceAll('\\', '/').endsWith('/src/AppShell.tsx')) return 'export default () => null'
  },
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), unpublishedTests, mcpHere, registryStaysOut, landingOnly],
  // Overridden in CI with --base=/OOP/ when publishing to GitHub Pages.
  base: '/',
  worker: { format: 'es' },
  // The prerender bundle runs in plain Node, so it carries its own dependencies.
  ssr: { noExternal: true },
  build: {
    target: 'es2022',
    // scripts/prerender.ts reads the manifest for each page's chunks. The server build is only read by that script.
    manifest: !isSsrBuild,
    copyPublicDir: !isSsrBuild,
    chunkSizeWarningLimit: 3000,
    // No manualChunks here on purpose.
    //
    // The rule that used to live here matched on the substring monaco-editor,
    // which put @monaco-editor/react in the monaco chunk while its own
    // dependency state-local went to vendor. The two chunks then imported each
    // other, and state-local was still undefined when the monaco chunk ran its
    // top level code: the whole app rendered a blank page in a production
    // build while dev was fine.
    //
    // Rollup already splits monaco out on its own, because the editor is
    // reached through a dynamic import, and it orders chunks so a module is
    // initialised before anything that reads it. Hand splitting a package
    // away from its dependency is what broke that guarantee.
  },
}))
