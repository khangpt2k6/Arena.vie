import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

/*
 * The copy of a test suite in .problem-tests/ (see scripts/problem_tests.py),
 * for Node scripts and the dev server. Null when the published version should
 * be used instead: no local file, or one that is only out of date.
 */
const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const json = async (path) => JSON.parse(await readFile(path, 'utf-8').catch(() => '{}'))

export async function localTests(name, { editedOnly = false } = {}) {
  if (!/^[a-z0-9-]+$/.test(name)) return null
  const text = await readFile(at(`../.problem-tests/${name}.tests.json`), 'utf-8').catch(() => null)
  if (text === null) return null
  const version = createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex').slice(0, 16)
  const published = (await json(at('../src/problems/tests.manifest.json'))).files?.[name]
  if (version === published) return editedOnly ? null : text
  const synced = (await json(at('../.problem-tests/state.json')))[name]
  return version === synced ? null : text
}
