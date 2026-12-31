/*
 * Runs a Python script with the Python this system has: the `py` launcher on
 * Windows, `python3` everywhere else.
 *
 *     node scripts/py.mjs scripts/check_levels.py
 */
import { spawnSync } from 'node:child_process'

const python = process.platform === 'win32' ? 'py' : 'python3'
const { error, status } = spawnSync(python, process.argv.slice(2), { stdio: 'inherit' })
if (error) console.error(`Python 3 has to be on the PATH as ${python}: ${error.message}`)
process.exitCode = status ?? 1
