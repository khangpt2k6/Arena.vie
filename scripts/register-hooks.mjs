import { register } from 'node:module'
import { pathToFileURL } from 'node:url'
import { localTests } from './local-tests.mjs'

register('./raw-hooks.mjs', pathToFileURL(import.meta.filename))

// Judge the test cases in .problem-tests/, see src/problems/tests.ts.
globalThis.__localTests = localTests
