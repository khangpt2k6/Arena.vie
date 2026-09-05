import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const RAW = '?raw'

/** Mirrors Vite's `?raw` import so verify.ts can load the same modules the app does. */
export async function resolve(specifier, context, next) {
  if (specifier.endsWith(RAW)) {
    return {
      url: new URL(specifier, context.parentURL).href,
      shortCircuit: true,
    }
  }
  return next(specifier, context)
}

export async function load(url, context, next) {
  if (url.endsWith(RAW)) {
    const path = fileURLToPath(url.slice(0, -RAW.length))
    const source = await readFile(path, 'utf-8')
    return {
      format: 'module',
      shortCircuit: true,
      source: `export default ${JSON.stringify(source)}`,
    }
  }
  return next(url, context)
}
