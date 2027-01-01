/**
 * How well does a small model on this computer do in an AI round? Puts a round
 * at the start of a stage with the earlier ones solved, lets the model work
 * with every edit accepted, and runs the stage's visible tests, all on the
 * Python runtime of the site.
 * After that the hidden ones, which neither the model nor the solver sees.
 *
 *   npm run try-local -- --url http://localhost:8080/v1 [--model name] [--only ai-ride-fares:2] [--window 8192] [--show]
 *
 * Needs a server with an OpenAI compatible API. Grammars are sent the way
 * llama.cpp takes them. Not part of any check: it is slow and it needs a model.
 */
import { parseArgs } from 'node:util'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { agentLoop, toolArgs } from '../src/lib/ai/loop'
import type { AgentHost } from '../src/lib/ai/loop'
import { askProgram } from '../src/lib/ai/local/programs'
import type { LocalModel } from '../src/lib/ai/local/types'
import { SMALL_STEPS, smallThink } from '../src/lib/ai/small/agent'
import type { Generate } from '../src/lib/ai/small/agent'
import { loadRook } from '../src/lib/rook'
import { applyEdits } from '../src/lib/rook/edits'
import { HIDDEN_DIR, gradingFiles } from '../src/problems/codebase/grading'
import { PROBLEMS } from './check_rook_rounds'
import { Engine } from './engine'

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:8080/v1' },
    model: { type: 'string', default: '' },
    only: { type: 'string', multiple: true },
    window: { type: 'string', default: '8192' },
    steps: { type: 'string', default: '40' },
    'no-grammar': { type: 'boolean', default: false },
    show: { type: 'boolean', default: false },
  },
})

const local: LocalModel = { engine: values['no-grammar'] ? 'openai' : 'llamacpp', id: values.model || 'local', name: values.model || 'local', app: 'the server', baseUrl: values.url.replace(/\/v1\/?$/, '') }
let spent = { ms: 0, calls: 0 }

/** The way the site asks, stream and all. */
const generate: Generate = async (messages, options) => {
  const started = Date.now()
  const answer = await askProgram(local, { messages, ...options }, Number(values.window))
  spent = { ms: spent.ms + Date.now() - started, calls: spent.calls + 1 }
  if (values.show) console.log(`\n    --- ${Date.now() - started} ms\n${answer.text.replace(/^/gm, '    | ')}`)
  return answer
}

const engine = new Engine()
let done = 0
let held = 0
let all = 0
for (const [slug, load] of Object.entries(PROBLEMS)) {
  const problem = await load()
  const script = await loadRook(slug)
  const starter = Object.fromEntries(Object.entries(problem.workspace!.files).map(([path, text]) => [path, text]))
  let files: Record<string, string> = { ...starter }
  for (const stage of script.stages) {
    const label = `${slug}:${stage.stage}`
    if (!values.only || values.only.some((wanted) => label.startsWith(wanted))) {
      all += 1
      spent = { ms: 0, calls: 0 }
      const now = { ...files }
      let edits = 0
      const host: AgentHost = {
        paths: () => Object.keys(now),
        read: (path) => now[path],
        run: (command, over) => engine.command({ ...now, ...over }, command),
        propose: async (change) => {
          now[change.path] = change.after
          edits += 1
          return true
        },
      }
      const history: AssistMessage[] = [{ role: 'user', content: `Do Stage ${stage.stage}.` }]
      const think = smallThink({ problem: problem.title, host, generate, window: Number(values.window), grammar: !values['no-grammar'], onTrial: (trial) => trials.push(`${trial.place || trial.path}=${trial.effect}`) })
      let steps = 0
      const trials: string[] = []
      const trail: string[] = []
      const ended = new AbortController()
      try {
        await agentLoop({
          history,
          host,
          think,
          signal: ended.signal,
          steps: SMALL_STEPS,
          onUpdate: (next) => {
            const last = next.at(-1)!
            if (values.show && last.role === 'tool' && last.content.startsWith('exit')) console.log(last.content.slice(-900).replace(/^/gm, '    > '))
            if (last.role !== 'assistant') return
            const [call] = last.tool_calls ?? []
            trail.push(call ? `${call.function.name.split('_')[0]} ${toolArgs(call).path ?? toolArgs(call).command ?? ''}` : 'done')
            steps += 1
            if (steps >= Number(values.steps)) ended.abort()
          },
        })
      } catch (error) {
        if (!ended.signal.aborted) trail.push(`FAILED ${String(error).slice(0, 160)}`)
      }
      const result = await engine.command(now, `pytest -k stage${stage.stage}`)
      let earlier = 0
      for (const { stage: before } of script.stages) if (before < stage.stage) earlier += (await engine.command(now, `pytest -k stage${before}`)).code ? 1 : 0
      const passed = result.code === 0
      const grade = await engine.grade(now, gradingFiles(problem.workspace!))
      const ofStage = (test: string) => test.startsWith(`${HIDDEN_DIR}/`) && test.includes(`stage${stage.stage}`)
      const right = grade.passed.filter(ofStage).length
      const hidden = right + Object.keys(grade.failed).filter(ofStage).length
      done += passed ? 1 : 0
      held += passed && right === hidden ? 1 : 0
      const summary = /(\d+ (?:passed|failed).*?) in /.exec(result.output)?.[1] ?? result.output.trim().split('\n').at(-1)?.slice(0, 90)
      console.log(`${passed ? 'ok  ' : 'no  '} ${label.padEnd(32)} ${summary?.padEnd(34)} hidden ${right} of ${hidden}   ${edits} edits, ${spent.calls} replies, ${(spent.ms / 1000).toFixed(0)} s   ${trail.filter((entry) => !entry.startsWith('read')).join(' > ')}   [${trials.join(', ')}]${earlier && passed ? '   (broke another stage)' : ''}`)
    }
    // On to the next stage the way it should have been done.
    for (const step of stage.steps) {
      const take = step.takes.at(-1)!
      const next = applyEdits(files[take.path], take.edits)
      if (next !== null) files = { ...files, [take.path]: next }
    }
  }
}
engine.close()
console.log(`\n${done} of ${all} stages pass their visible tests, ${held} of them the hidden ones as well`)
