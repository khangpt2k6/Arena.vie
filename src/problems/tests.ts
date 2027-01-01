import manifest from './tests.manifest.json'
import type { TestCase } from './types'

/*
 * Test cases are not in this repository. Each suite is a file in a public
 * Supabase bucket, named after its own content, and tests.manifest.json holds
 * the version every problem uses. scripts/problem_tests.py moves them.
 *
 * A published file never changes, so the browser may keep it for good, and a
 * tab still running last week's build reads last week's cases. The desktop app
 * has all of them in its own folder (VITE_TESTS).
 */
type SuiteName = keyof typeof manifest.files

/** Set by scripts/register-hooks.mjs, so Node scripts judge the copies on disk. */
type LocalTests = (name: string) => Promise<string | null>
const local = (globalThis as { __localTests?: LocalTests }).__localTests

const loaded = new Map<string, Promise<TestCase[]>>()

async function get(url: string): Promise<TestCase[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return (await response.json()) as TestCase[]
}

async function load(name: SuiteName): Promise<TestCase[]> {
  const text = await local?.(name)
  if (text) return JSON.parse(text) as TestCase[]

  // The dev server answers with a suite that is edited here and not published
  // yet, and with 204 for every other one. See vite.config.ts.
  if (import.meta.env?.DEV) {
    const response = await fetch(`/__problem-tests/${name}`)
    if (response.status === 200) return (await response.json()) as TestCase[]
  }

  const url = `${import.meta.env?.VITE_TESTS ?? manifest.base}/${name}.${manifest.files[name]}.json`
  try {
    // One more try, since a dropped request would leave the page unrunnable.
    return await get(url).catch(() => get(url))
  } catch (cause) {
    throw new Error("The test cases didn't load. Check your connection and try again.", { cause })
  }
}

/**
 * The `loadTests` of a problem, by the name its files share. Nothing is
 * fetched until something judges, and a suite is fetched once per visit. The
 * name has to be in the manifest, so a problem whose suite was never published
 * fails the type check rather than the visitor.
 */
export function testsFrom(name: SuiteName): () => Promise<TestCase[]> {
  return () => {
    const pending = loaded.get(name) ?? load(name)
    loaded.set(name, pending)
    // A failed load is forgotten, so the next Run or Submit asks again.
    pending.catch(() => loaded.delete(name))
    return pending
  }
}
