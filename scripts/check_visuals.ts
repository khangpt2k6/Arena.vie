/**
 * Holds every trace visual to the reference solution.
 *
 * A visual re implements enough of a problem to draw it. That model could drift
 * from the reference and nobody would notice, because a wrong picture still
 * looks like a picture. So replay every sample case through the adapter and
 * compare the output it derives against the output the trace recorded.
 *
 * Also checks that each class map is well formed, since a dangling edge would
 * silently drop an arrow from the diagram.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_visuals.ts [slug]
 */
import { foldTrace } from '../src/lib/visual/types'
import { problems } from '../src/problems'
import { VISUAL_SLUGS, loadVisual } from '../src/visuals'

const only = process.argv[2]
const failures: string[] = []

function fail(message: string): void {
  failures.push(message)
  console.error(`  FAIL ${message}`)
}

function checkClassMap(slug: string): void {
  const problem = problems.find((entry) => entry.slug === slug)
  if (!problem?.classMap) return

  const { nodes, edges, flows } = problem.classMap
  const names = new Set(nodes.map((node) => node.name))

  if (nodes.length === 0) fail(`${slug}: class map has no nodes`)

  for (const edge of edges) {
    if (!names.has(edge.from)) fail(`${slug}: edge from unknown class ${edge.from}`)
    if (!names.has(edge.to)) fail(`${slug}: edge to unknown class ${edge.to}`)
  }

  for (const [method, chain] of Object.entries(flows)) {
    if (chain.length === 0) fail(`${slug}: flow ${method} is empty`)
    for (const name of chain) {
      if (!names.has(name)) fail(`${slug}: flow ${method} names unknown class ${name}`)
    }
    // Every hop has to be a real arrow or the diagram lights nothing.
    for (let index = 0; index + 1 < chain.length; index += 1) {
      const hop = edges.some(
        (edge) => edge.from === chain[index] && edge.to === chain[index + 1],
      )
      if (!hop) fail(`${slug}: flow ${method} hops ${chain[index]}->${chain[index + 1]} with no edge`)
    }
  }
}

async function checkVisual(slug: string): Promise<number> {
  const problem = problems.find((entry) => entry.slug === slug)
  if (!problem) {
    fail(`${slug}: registered as a visual but there is no such problem`)
    return 0
  }

  const adapter = await loadVisual(slug)
  if (!adapter) {
    fail(`${slug}: no adapter loaded`)
    return 0
  }

  const all = await problem.loadTests()
  const samples = all.filter((test) => test.sample && test.steps?.length)
  if (samples.length === 0) {
    fail(`${slug}: no sample case carries a recorded trace`)
    return 0
  }

  let checked = 0

  for (const sample of samples) {
    const steps = sample.steps ?? []
    let folded
    try {
      folded = foldTrace(adapter, steps)
    } catch (error) {
      fail(`${slug} / ${sample.id}: threw while folding - ${(error as Error).message}`)
      continue
    }

    for (let index = 0; index < steps.length; index += 1) {
      const expected = steps[index].out
      const actual = folded.out[index]
      const same =
        actual.length === expected.length &&
        actual.every((line, offset) => line === expected[offset])

      if (!same) {
        fail(
          `${slug} / ${sample.id}: command ${index + 1} \`${steps[index].cmd}\`\n` +
            `      trace says  ${JSON.stringify(expected)}\n` +
            `      visual says ${JSON.stringify(actual)}`,
        )
      }
      checked += 1
    }
  }

  return checked
}

const slugs = only ? VISUAL_SLUGS.filter((slug) => slug === only) : VISUAL_SLUGS

if (only && slugs.length === 0) {
  console.error(`No visual registered for "${only}".`)
  process.exit(1)
}

for (const slug of slugs) {
  const before = failures.length
  checkClassMap(slug)
  const commands = await checkVisual(slug)
  if (failures.length === before) {
    console.log(`  ok   ${slug} (${commands} commands)`)
  }
}

// A class map on a problem with no visual still has to be well formed.
for (const problem of problems) {
  if (!problem.classMap || VISUAL_SLUGS.includes(problem.slug)) continue
  if (only && problem.slug !== only) continue
  const before = failures.length
  checkClassMap(problem.slug)
  if (failures.length === before) console.log(`  ok   ${problem.slug} (class map)`)
}

if (failures.length > 0) {
  console.error(`\n${failures.length} visual problem(s).`)
  process.exit(1)
}

console.log('\nEvery visual agrees with its recorded trace.')
