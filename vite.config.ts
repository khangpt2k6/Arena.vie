import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { localTests } from './scripts/local-tests.mjs'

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

export default defineConfig({
  plugins: [react(), tailwindcss(), unpublishedTests],
  // Overridden in CI with --base=/OOP/ when publishing to GitHub Pages.
  base: '/',
  worker: { format: 'es' },
  build: {
    target: 'es2022',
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
})
