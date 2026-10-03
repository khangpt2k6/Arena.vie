/**
 * Holds every system design round to the shape its page relies on.
 *
 * The page lays the answer out as six stages and scores the rubric ticked
 * against all of them, so a stage with an empty rubric would be a free point
 * nobody earns and a missing stage would vanish from the answer. Follow-ups
 * are most of what the real round is, so fewer than three is not a round.
 * The category and the spec have to agree too: a `design` problem without a
 * spec would fall through to the coding page with nothing to run.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_system_design.ts
 */
import { problems, roomReady } from '../src/problems'
import { DESIGN_STAGE_IDS } from '../src/problems/types'

const MIN_FOLLOW_UPS = 3
const MIN_RUBRIC = 3
/** Typographic dashes are banned from authored text in this repository. */
const DASHES = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']')

const failures: string[] = []
let checked = 0

for (const problem of problems) {
  const spec = problem.systemDesign
  const fail = (detail: string) => failures.push(`${problem.slug}: ${detail}`)

  if (problem.category === 'design' && !spec) fail('category is design but there is no systemDesign spec')
  if (!spec) continue
  checked += 1

  if (problem.category !== 'design') fail(`has a systemDesign spec but its category is ${problem.category}`)
  if (problem.group !== 'design') fail(`has a systemDesign spec but sits in group ${problem.group}`)
  if (roomReady(problem)) fail('roomReady lets it into an interview room, which cannot show it')
  if (!spec.prompt.trim()) fail('the prompt is empty')
  if (!spec.source.trim()) fail('the "Where this comes from" source is empty')
  if (!spec.reference.trim()) fail('the reference answer is empty')

  const ids = spec.stages.map((stage) => stage.id).join(',')
  if (ids !== DESIGN_STAGE_IDS.join(',')) fail(`stages are ${ids}, expected ${DESIGN_STAGE_IDS.join(',')}`)
  for (const stage of spec.stages) {
    if (!stage.guidance.trim()) fail(`stage ${stage.id} has no guidance`)
    const points = stage.rubric.filter((point) => point.trim())
    if (points.length < MIN_RUBRIC) fail(`stage ${stage.id} has ${points.length} rubric points, needs at least ${MIN_RUBRIC}`)
    if (points.length !== stage.rubric.length) fail(`stage ${stage.id} has a blank rubric point`)
    if (new Set(points).size !== points.length) fail(`stage ${stage.id} repeats a rubric point`)
  }

  const asks = spec.followUps.filter((question) => question.trim())
  if (asks.length < MIN_FOLLOW_UPS) fail(`has ${asks.length} follow-ups, needs at least ${MIN_FOLLOW_UPS}`)

  const text = [
    spec.prompt,
    spec.source,
    spec.reference,
    ...spec.followUps,
    ...spec.stages.flatMap((stage) => [stage.guidance, ...stage.rubric]),
    problem.summary,
    ...problem.hints,
  ]
  if (text.some((entry) => DASHES.test(entry))) fail('contains an en dash or em dash')

  const points = spec.stages.reduce((sum, stage) => sum + stage.rubric.length, 0)
  console.log(`  ok   ${problem.slug.padEnd(34)} ${spec.stages.length} stages, ${points} rubric points, ${asks.length} follow-ups`)
}

if (checked === 0) failures.push('no system design problems found')

if (failures.length > 0) {
  for (const line of failures) console.error(`  FAIL ${line}`)
  console.error(`\n${failures.length} system design check(s) failed.`)
  process.exit(1)
}

console.log(`\nChecked ${checked} system design rounds. Every one has all six stages, a rubric in each and enough follow-ups.`)
