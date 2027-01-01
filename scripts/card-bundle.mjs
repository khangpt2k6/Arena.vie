// The card of the merge queue (src/card) as one HTML page with everything in
// it, which is the form a chat app wants: it runs the page in a frame that
// cannot load a script or a stylesheet from anywhere.
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { build } from 'vite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE = 'https://arenaofoop.vercel.app'

/** The card has no Python in it, so it shows the results on record. */
const recorded = {
  name: 'recorded-proofs',
  enforce: 'pre',
  resolveId: (source) => (source.endsWith('/queue/proof') ? fileURLToPath(new URL('../src/card/proof.ts', import.meta.url)) : null),
}

export async function bundleCard() {
  const { output } = await build({
    configFile: false,
    root: ROOT,
    // The one file it asks for is the display face, by the address the site's own build gives it.
    base: `${SITE}/`,
    logLevel: 'warn',
    publicDir: false,
    plugins: [recorded, react(), tailwindcss()],
    build: {
      write: false,
      target: 'es2022',
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      modulePreload: false,
      rollupOptions: { input: fileURLToPath(new URL('../src/card/main.tsx', import.meta.url)), output: { inlineDynamicImports: true } },
    },
  })
  const js = output.filter((file) => file.type === 'chunk').map((file) => file.code).join('\n')
  const css = output.filter((file) => file.fileName.endsWith('.css')).map((file) => file.source).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Pull request</title>
<style>${css.replaceAll('</style', '<\\/style')}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script>
</body>
</html>
`
}
