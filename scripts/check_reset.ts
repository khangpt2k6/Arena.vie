/**
 * Holds the per-level Reset in the editor to fixed behaviour.
 *
 * `resetLevel` (in `src/problems/starter.ts`) rewrites part of the solver's
 * buffer, so getting a method's extent wrong either leaves half of their old
 * body behind or eats the next level's code. This runs it over every banded
 * starter in the catalogue, in both languages: every method gets a typed-in
 * body first, then each level is reset on its own and only that level's
 * methods may come back as stubs.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_reset.ts
 */
import { problems } from '../src/problems'
import {
  declaredName,
  insertStubs,
  isBanded,
  methodsAtLevel,
  pendingStubs,
  resetLevel,
  rewindTo,
  starterUpTo,
} from '../src/problems/starter'

const failures: string[] = []
let checked = 0

const PY_FILLER = (pad: string) => [
  `${pad}    total = 0`,
  '',
  '# a note left at column 0 mid method',
  `${pad}    for i in range(3):`,
  `${pad}        total += i  # TYPED`,
  `${pad}    return total`,
]

const JS_FILLER = (pad: string) => [
  `${pad}  const s = "}{ TYPED";`,
  `${pad}  // a } in a comment`,
  `${pad}  if (s) {`,
  `${pad}    return { a: [1, 2] };`,
  `${pad}  }`,
]

/** Every public declaration with a typed body spliced in under its header. */
function typeInto(code: string): string {
  const out: string[] = []
  const all = code.split('\n')
  for (let index = 0; index < all.length; index += 1) {
    const line = all[index]
    out.push(line)
    const name = declaredName(line)
    if (!name || name.startsWith('__') || name === 'constructor') continue
    const pad = line.slice(0, line.length - line.trimStart().length)
    if (/^\s*def\s/.test(line)) {
      // Past a signature that runs over several lines.
      while (!/:\s*(#.*)?$/.test(all[index]) && index + 1 < all.length) {
        index += 1
        out.push(all[index])
      }
      out.push(...PY_FILLER(pad))
    } else {
      while (!all[index].includes('{') && index + 1 < all.length) {
        index += 1
        out.push(all[index])
      }
      out.push(...JS_FILLER(pad))
    }
  }
  return out.join('\n')
}

const typedCount = (code: string) => code.split('\n').filter((line) => line.includes('TYPED')).length

for (const problem of problems) {
  const levels = Math.max(problem.levels.length, 1)
  if (levels < 2) continue
  for (const [language, source] of Object.entries(problem.starter)) {
    if (!source || !isBanded(source)) continue
    const scaffold = starterUpTo(source, levels).replace(/\r\n?/g, '\n')
    const where = `${problem.slug} (${language})`

    // A fresh scaffold has nothing to reset: every level leaves it as it was.
    for (let level = 1; level <= levels; level += 1) {
      const { code } = resetLevel(source, level, scaffold)
      checked += 1
      if (code !== scaffold) failures.push(`${where}: level ${level} changed an untouched scaffold`)
    }

    // Each level on its own takes back only its own methods' typing.
    const typed = typeInto(scaffold)
    const before = typedCount(typed)
    let all = typed
    for (let level = 1; level <= levels; level += 1) {
      const { code, reset } = resetLevel(source, level, typed)
      checked += 1
      const left = typedCount(code)
      if (reset.length > 0 && left !== before - reset.length) {
        failures.push(`${where}: level ${level} reset ${reset.join(', ')} but ${before - left} typed lines went`)
      }
      all = resetLevel(source, level, all).code
    }

    // Every level reset in turn is the scaffold again, line for line.
    checked += 1
    if (all !== scaffold) {
      const a = all.split('\n')
      const b = scaffold.split('\n')
      const at = a.findIndex((line, index) => line !== b[index])
      failures.push(`${where}: resetting every level is not the scaffold (line ${at + 1}: ${JSON.stringify(a[at])} vs ${JSON.stringify(b[at])})`)
    }
  }
}

// "Add level N stubs" on a pad file: the stubs go above the `__main__` block,
// and the file comes out as the full starter, blank lines aside.
const squash = (code: string) => code.replace(/\r\n?/g, '\n').replace(/\n\s*\n/g, '\n').trim()
for (const problem of problems) {
  const levels = Math.max(problem.levels.length, 1)
  const source = problem.starter.python
  if (levels < 2 || !source || !isBanded(source) || !/^if __name__/m.test(source)) continue
  // A level that only adds a comment has no stub to hand over.
  if (Array.from({ length: levels - 1 }, (_, i) => methodsAtLevel(source, i + 2)).some((names) => names.length === 0)) continue
  const opened = starterUpTo(source, 1)
  const grown = insertStubs(opened, pendingStubs(source, levels, opened))
  checked += 1
  if (squash(grown) !== squash(starterUpTo(source, levels))) {
    failures.push(`${problem.slug}: added stubs do not land where the full starter has them`)
  }
}

// "Go back to level N": later levels leave the file, level N is stubs again,
// earlier levels keep what was typed.
for (const problem of problems) {
  const levels = Math.max(problem.levels.length, 1)
  if (levels < 2) continue
  for (const [language, source] of Object.entries(problem.starter)) {
    if (!source || !isBanded(source)) continue
    const where = `${problem.slug} (${language})`
    const full = starterUpTo(source, levels)
    const typed = typeInto(full)
    for (let level = 1; level < levels; level += 1) {
      const target = starterUpTo(source, level)
      checked += 2
      if (squash(rewindTo(source, level, full)) !== squash(target)) {
        failures.push(`${where}: going back to ${level} from a fresh scaffold is not the level ${level} scaffold`)
      }
      // Typed earlier levels survive: resetting them afterwards lands on the scaffold.
      let back = rewindTo(source, level, typed)
      for (let earlier = 1; earlier < level; earlier += 1) back = resetLevel(source, earlier, back).code
      if (squash(back) !== squash(target)) {
        const a = squash(back).split('\n')
        const b = squash(target).split('\n')
        const at = a.findIndex((line, index) => line !== b[index])
        failures.push(`${where}: going back to ${level} from typed code left the wrong file (${JSON.stringify(a[at])} vs ${JSON.stringify(b[at])})`)
      }
    }
  }
}

// Without a main block they still go on the end.
checked += 1
if (insertStubs('def a():\n    pass\n', 'def b():\n    pass\n') !== 'def a():\n    pass\n\ndef b():\n    pass\n') {
  failures.push('insertStubs: a file with no __main__ should get the stubs appended')
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`  FAIL ${failure}`)
  console.error(`check_reset: ${failures.length} failure(s) in ${checked} checks`)
  process.exit(1)
}
console.log(`check_reset: ok (${checked} checks)`)
