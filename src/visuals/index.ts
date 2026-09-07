import type { AnyVisualAdapter } from '../lib/visual/types'

/**
 * Slug to visual, loaded on demand.
 *
 * Dynamic imports rather than a static map: the main bundle already carries
 * Monaco and Pyodide, and a visual is only ever needed on one problem page.
 * A slug that is absent simply has no Visualize tab.
 */

type Loader = () => Promise<{ adapter: AnyVisualAdapter }>

const LOADERS: Record<string, Loader> = {
  'lru-cache': () => import('./lru-cache'),
  'parking-lot': () => import('./parking-lot'),
  'state-vending-machine': () => import('./state-vending-machine'),
  'composite-file-tree': () => import('./composite-file-tree'),
  'observer-stock-ticker': () => import('./observer-stock-ticker'),
  'elevator-system': () => import('./elevator-system'),
}

export const VISUAL_SLUGS = Object.keys(LOADERS)

export function hasVisual(slug: string): boolean {
  return slug in LOADERS
}

export async function loadVisual(slug: string): Promise<AnyVisualAdapter | null> {
  const loader = LOADERS[slug]
  if (!loader) return null
  return (await loader()).adapter
}
