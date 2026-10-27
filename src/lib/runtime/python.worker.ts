/// <reference lib="webworker" />
import harnessSource from './py/harness.py?raw'
import analyzerSource from './py/analyzer.py?raw'
import workspaceSource from './py/workspace.py?raw'
import lintSource from './py/lint.py?raw'
import { PY_IMPORTS } from '../../problems/leetcode'

const PYODIDE_VERSION = 'v0.28.3'
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`
const MODULE_DIR = '/oop_arena'

type Incoming =
  | { type: 'init' }
  | { type: 'run'; id: number; userCode: string; runnerCode: string; input: string }
  | { type: 'runIo'; id: number; userCode: string; input: string; outputFile?: boolean }
  | { type: 'analyze'; id: number; userCode: string; starterCode?: string; functional?: boolean }
  | { type: 'command'; id: number; files: string; command: string }
  | { type: 'lint'; id: number; userCode: string }

interface PyModule {
  oop_arena_run?: (a: string, b: string, c: string) => string
  oop_arena_run_io?: (a: string, b: string, outputFile: boolean) => string
  analyze?: (a: string, functional: boolean) => string
  review_fix?: (starter: string, submission: string) => string
  run_command?: (files: string, command: string) => string
  lint?: (source: string) => string
  set_prelude?: (source: string) => void
}

let harness: PyModule | null = null
let analyzer: PyModule | null = null
let workspace: PyModule | null = null
let linter: PyModule | null = null
let booting: Promise<void> | null = null

const ctx = self as unknown as DedicatedWorkerGlobalScope

function post(message: unknown) {
  ctx.postMessage(message)
}

async function boot(): Promise<void> {
  if (harness && analyzer && workspace && linter) return
  if (!booting) {
    booting = (async () => {
      post({ type: 'progress', message: 'Downloading the Python runtime, about 10MB on first load' })
      const mod = await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`)
      const py = await mod.loadPyodide({ indexURL: INDEX_URL })
      post({ type: 'progress', message: 'Preparing the judge' })
      py.FS.mkdirTree(MODULE_DIR)
      py.FS.writeFile(`${MODULE_DIR}/oop_harness.py`, harnessSource, { encoding: 'utf8' })
      py.FS.writeFile(`${MODULE_DIR}/oop_analyzer.py`, analyzerSource, { encoding: 'utf8' })
      py.FS.writeFile(`${MODULE_DIR}/oop_workspace.py`, workspaceSource, { encoding: 'utf8' })
      py.FS.writeFile(`${MODULE_DIR}/oop_lint.py`, lintSource, { encoding: 'utf8' })
      py.runPython(`import sys\nsys.path.insert(0, ${JSON.stringify(MODULE_DIR)})`)
      harness = py.pyimport('oop_harness')
      analyzer = py.pyimport('oop_analyzer')
      workspace = py.pyimport('oop_workspace')
      linter = py.pyimport('oop_lint')
      linter!.set_prelude!(PY_IMPORTS)
    })().catch((error) => {
      booting = null
      throw error
    })
  }
  await booting
}

ctx.onmessage = async (event: MessageEvent<Incoming>) => {
  const message = event.data

  if (message.type === 'init') {
    try {
      await boot()
      post({ type: 'ready' })
    } catch (error) {
      post({ type: 'bootError', message: describe(error) })
    }
    return
  }

  const { id } = message
  try {
    await boot()
  } catch (error) {
    post({ type: 'failure', id, message: describe(error) })
    return
  }

  try {
    if (message.type === 'run') {
      const raw = harness!.oop_arena_run!(message.userCode, message.runnerCode, message.input)
      post({ type: 'runResult', id, payload: raw })
    } else if (message.type === 'lint') {
      post({ type: 'lintResult', id, payload: linter!.lint!(message.userCode) })
    } else if (message.type === 'command') {
      // A codebase problem's terminal: the files are written into a fresh
      // folder, one shell line runs there, and the folder is thrown away.
      const raw = workspace!.run_command!(message.files, message.command)
      post({ type: 'runResult', id, payload: raw })
    } else if (message.type === 'runIo') {
      // A problem written in a room has no runner: the file is the whole
      // program, stdin is the case input and stdout is what gets compared.
      const raw = harness!.oop_arena_run_io!(message.userCode, message.input, Boolean(message.outputFile))
      post({ type: 'runResult', id, payload: raw })
    } else {
      const analysis = JSON.parse(analyzer!.analyze!(message.userCode, Boolean(message.functional)))
      const payload: { analysis: unknown; fix?: unknown } = { analysis }
      if (message.starterCode) {
        payload.fix = JSON.parse(analyzer!.review_fix!(message.starterCode, message.userCode))
      }
      post({ type: 'analyzeResult', id, payload: JSON.stringify(payload) })
    }
  } catch (error) {
    post({ type: 'failure', id, message: describe(error) })
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}
