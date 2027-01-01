/**
 * What a small model gets to see. It cannot go looking for itself, so the
 * files are picked for it, from what the task, the README and the failing
 * tests name.
 */
import type { AgentHost } from '../loop'
import { STANDARD, namesIn, offers, placesIn, sourceOf } from './splice'

type Files = Pick<AgentHost, 'paths' | 'read'>

/** Code runs at a little over three characters a token. Better to guess high. */
export const tokensIn = (text: string) => Math.ceil(text.length / 3.2)

const isTest = (path: string) => path.startsWith('tests/')

const SIGNATURE = /^([ \t]*)(?:async\s+)?def\s+(\w+)\s*(\([\s\S]*?\))\s*(?:->[^:]+)?:/gm

/** A file in one line: its functions, and its classes with their methods. */
export function outline(path: string, source: string): string {
  if (!path.endsWith('.py') || isTest(path)) return path
  const plain = (args: string) => args.replace(/\s+/g, ' ').replace(/\b(self|cls),?\s*/, '').replace(/:\s*[^,)=]+/g, '')
  const signatures = new Map([...source.matchAll(SIGNATURE)].map(([, indent, name, args]) => [`${indent.length}:${name}`, plain(args)]))
  const parts = [...namesIn(source)].map(([name, methods]) => {
    if (signatures.has(`0:${name}`)) return `${name}${signatures.get(`0:${name}`)}`
    const shown = methods.filter((method) => !method.startsWith('__')).map((method) => `${method}${signatures.get(`4:${method}`) ?? '()'}`)
    return `class ${name}${shown.length ? ` with ${shown.join(', ')}` : ''}`
  })
  return parts.length ? `${path}: ${parts.join('; ')}` : path
}

export const stagesIn = (text: string) => [...text.matchAll(/\bstage\s*#?\s*(\d)/gi)].map((match) => Number(match[1]))

/** Sections of a round's README that are about the round and not about the code. */
const ABOUT_THE_ROUND = /working with|assistant|setup|project layout|if you (?:finish|have time)|(?:look|graded|scored)|hints?$/i

/** The README without what is about the round, and without the stages nobody asked about. */
export function readmeFor(readme: string, stages: number[]): string {
  return readme
    .replace(/\r/g, '')
    .split(/^(?=## )/m)
    .filter((section, index) => {
      if (index === 0) return true
      const title = section.split('\n', 1)[0]
      if (ABOUT_THE_ROUND.test(title)) return false
      const [stage] = stagesIn(title)
      return !stage || !stages.length || stages.includes(stage)
    })
    .map((section) => section.trim())
    .join('\n\n')
}

/** Only what the README says about these stages, for finding the files they name. */
function specOf(readme: string, stages: number[]): string {
  if (!stages.length) return ''
  return readme
    .split(/^(?=## )/m)
    .filter((section) => stagesIn(section.split('\n', 1)[0]).some((stage) => stages.includes(stage)))
    .join('\n')
}

const words = (text: string) => new Set(text.match(/[A-Za-z_]\w{2,}/g) ?? [])

/**
 * The files a task is about, best first. Named in the task or by a failing
 * test counts most, then what the README says about the stage, then how close
 * a file is to the tests that fail: the cause of a bug is often one import
 * further down than the place where it shows.
 */
export function filesFor(files: Files, asked: string, output: string, stages: number[]): string[] {
  const all = files.paths()
  const paths = all.filter((path) => !isTest(path) && path !== 'README.md' && path !== 'main.py' && !path.endsWith('__init__.py'))
  const spec = specOf(files.read('README.md') ?? '', stages)
  const score = new Map<string, number>()
  const add = (path: string, points: number) => score.set(path, (score.get(path) ?? 0) + points)
  const [inTask, inSpec, inOutput] = [asked, spec, output].map(words)
  for (const path of paths) {
    const base = path.slice(path.lastIndexOf('/') + 1)
    for (const [text, points] of [[asked, 8], [spec, 5], [output, 4]] as const) if (text.includes(base)) add(path, points)
    if (!path.endsWith('.py')) continue
    for (const [name, methods] of namesIn(files.read(path) ?? '')) {
      for (const [index, known] of [name, ...methods].entries()) {
        // `get` and `run` are in every text. A name with an underscore or a capital is not.
        const points = /[A-Z_]/.test(known) ? 2 : index ? 0.5 : 1
        if (inTask.has(known)) add(path, points * 2)
        if (inSpec.has(known)) add(path, points)
        if (inOutput.has(known)) add(path, points)
      }
    }
  }
  // Whoever reads a file that was named knows what is in it: rates.py for "config/rates.json".
  for (const [path] of [...score].filter(([path, points]) => points >= 4 && !path.endsWith('.py'))) {
    for (const reader of paths) if (reader.endsWith('.py') && (files.read(reader) ?? '').includes(path.slice(path.lastIndexOf('/') + 1))) add(reader, 3)
  }
  // Down the imports, from the files that were named and from the tests that fail, each step worth less.
  const importsOf = (path: string) =>
    [...(files.read(path) ?? '').matchAll(/^(?:from|import)\s+([\w.]+)/gm)].map(([, module]) => `${module.replace(/\./g, '/')}.py`).filter((path) => paths.includes(path))
  for (const [path, points] of [...score].filter(([, points]) => points >= 4)) for (const target of importsOf(path)) add(target, Math.min(2.5, points / 3))
  let level = all.filter((path) => isTest(path) && output.includes(path.slice(path.lastIndexOf('/') + 1)))
  const seen = new Set(level)
  for (let worth = 3; worth > 0 && level.length; worth -= 0.75) {
    level = [...new Set(level.flatMap(importsOf))].filter((path) => !seen.has(path))
    for (const path of level) {
      seen.add(path)
      add(path, worth)
    }
  }
  // A bug that shows in one place and has its cause in another tends to sit in what several files share.
  if (/\b(bugs?|cause|wrong|broken)\b/i.test(`${asked}\n${spec}`)) {
    const ranked = [...score.keys()]
    for (const path of ranked) add(path, Math.min(4, 1.3 * ranked.filter((other) => other !== path && importsOf(other).includes(path)).length))
  }
  return [...score].filter(([, points]) => points >= 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([path]) => path)
}

/** A part the task needs and the project does not have yet. */
export interface Gap {
  path: string
  /** "PricingService.complete_trip", "Receipt", "BACKORDERED" */
  place: string
  kind: 'def' | 'class' | 'set'
  /** What is known about it: its signature, or what it lacks. */
  says: string
}

const kindOf = (name: string): Gap['kind'] => (/^[A-Z][A-Z0-9_]+$/.test(name) ? 'set' : /^[A-Z]/.test(name) ? 'class' : 'def')

/**
 * What still has to be written, from the three places that say so: what the
 * failing tests import, what the errors miss, and what the README tells to
 * add to which file. A small model asked for a whole stage forgets half of
 * these and then repairs what was never broken.
 */
export function gapsIn(files: Files, stages: number[], output: string): Gap[] {
  const all = files.paths()
  const code = all.filter((path) => path.endsWith('.py') && !isTest(path) && path !== 'main.py')
  const sources = new Map(code.map((path) => [path, (files.read(path) ?? '').replace(/\r/g, '')]))
  const homes = homesOf(files)
  const gaps = new Map<string, Gap>()
  const add = (path: string, place: string, kind: Gap['kind'], says = '') => {
    const known = gaps.get(`${path} ${place}`)
    if (!known) gaps.set(`${path} ${place}`, { path, place, kind, says })
    else if (!known.says) known.says = says
  }
  const moduleOf = (name: string) => code.find((path) => path === `${name.replace(/\./g, '/')}.py`)
  const imported = (module: string, name: string) => {
    const path = moduleOf(module)
    if (path && !offers(sources.get(path)!, name)) add(path, name, kindOf(name))
  }
  const has = (owner: string, method: string) => namesIn(sources.get(homes.get(owner) ?? '') ?? '').get(owner)?.includes(method)

  for (const path of all) {
    if (!isTest(path) || !output.includes(path.slice(path.lastIndexOf('/') + 1))) continue
    for (const [, module, names] of (files.read(path) ?? '').matchAll(/^[ \t]*from\s+([\w.]+)\s+import\s+(\([^)]*\)|[^\n(]+)/gm)) {
      for (const [name] of names.replace(/\bas\s+\w+/g, '').matchAll(/\w+/g)) imported(module, name)
    }
  }

  for (const [, name, module] of output.matchAll(/cannot import name '(\w+)' from '([\w.]+)'/g)) imported(module, name)
  for (const [, module, name] of output.matchAll(/module '([\w.]+)' has no attribute '(\w+)'/g)) imported(module, name)
  const isData = (owner: string) => /^@(?:dataclasses\.)?dataclass\b/m.test(sourceOf(sources.get(homes.get(owner) ?? '') ?? '', owner))
  for (const [, owner, name] of output.matchAll(/'(\w+)' object has no attribute '(\w+)'/g)) {
    const path = homes.get(owner)
    if (!path || has(owner, name)) continue
    if (output.includes(`.${name}(`)) add(path, `${owner}.${name}`, 'def')
    else if (isData(owner)) add(path, owner, 'class', `has no ${name} yet`)
  }
  for (const [, called, name] of output.matchAll(/\b([\w.]+)\(\) got an unexpected keyword argument '(\w+)'/g)) {
    const [owner, method] = called.split('.')
    const path = homes.get(owner)
    if (!path || new RegExp(`\\b${name}\\b`).test(sourceOf(sources.get(path)!, method === '__init__' ? owner : called))) continue
    if (method === '__init__' && isData(owner)) add(path, owner, 'class', `has no ${name} yet`)
    else add(path, called, 'def', `does not take ${name} yet`)
  }

  // The README, one paragraph or step at a time, so that a name and its file belong together.
  const spec = specOf(files.read('README.md')?.replace(/\r/g, '') ?? '', stages)
  const classes = [...sources].flatMap(([path, source]) => [...namesIn(source)].filter(([, methods]) => methods.length).map(([name, methods]) => ({ path, name, methods })))
  const inSpec = words(spec)
  // "Add `restock(sku, qty)` to the service": the class this stage talks about most.
  const ranked = classes.map(({ path, name, methods }) => ({ path, name, count: methods.filter((method) => inSpec.has(method)).length })).sort((a, b) => b.count - a.count)
  const main = ranked[0]?.count && ranked[0].count !== ranked[1]?.count ? ranked[0] : null
  const isKnown = (name: string) => homes.has(name) || classes.some(({ methods }) => methods.includes(name))
  const quotedIn = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1].replace(/\s+/g, ' '))
  const filesIn = (texts: string[]) => [...new Set(texts.filter((text) => text.endsWith('.py')).flatMap((text) => code.filter((path) => path === text || path.endsWith(`/${text}`))))]
  // A step that names two files says in each sentence which one it means.
  const blocks = spec.split(/\n(?=\s*\n|\s*(?:\d+\.|-)\s)/).flatMap((block) => (filesIn(quotedIn(block)).length > 1 ? block.split(/(?<=\.)\s+(?=[A-Z])/) : [block]))
  for (const block of blocks) {
    const quoted = quotedIn(block)
    for (const text of quoted) {
      const [, owner, method] = /^(\w+)\.(\w+)\(/.exec(text) ?? []
      const path = homes.get(owner)
      if (path && !has(owner, method) && / -> |[(,] ?\w+/.test(text)) add(path, `${owner}.${method}`, 'def', text.slice(owner.length + method.length + 1))
    }
    const named = filesIn(quoted)
    if (!/\badd\b/i.test(block)) continue
    for (const text of quoted) {
      const [, name, rest] = /^([a-z_]\w*)(\([^)]*\) ->.*)$/.exec(text) ?? []
      if (!name || isKnown(name)) continue
      if (named.length === 1) add(named[0], name, 'def', rest)
      else if (main && !quoted.some((other) => other.endsWith('.py'))) add(main.path, `${main.name}.${name}`, 'def', rest)
    }
    if (named.length !== 1) continue
    for (const text of quoted) {
      const [, name, value] = /^([A-Z]\w+)( = .+)?$/.exec(text) ?? []
      if (!name || homes.has(name) || name in STANDARD || /^(?:True|False|None)$/.test(name)) continue
      // An error of Python itself, and a constant nobody gives a value, are not to be written.
      if (!value && (kindOf(name) === 'set' || (/(?:Error|Exception)$/.test(name) && !/\bsubclass/i.test(block)))) continue
      if (!offers(sources.get(named[0])!, name)) add(named[0], name, kindOf(name), value?.trim() ?? '')
    }
  }

  // Stubs the tests ran into, and the ones the README names. What other classes build on is meant to be empty.
  if (/\bNotImplementedError\b/.test(output)) {
    const bases = new Set([...sources.values()].flatMap((text) => [...text.matchAll(/^class\s+\w+\(([^)]*)\)/gm)].flatMap((match) => match[1].match(/\w+/g) ?? [])))
    for (const [path, source] of sources) {
      for (const place of placesIn(source)) {
        const [owner, method] = place.split('.')
        const name = method ?? owner
        if ((method && bases.has(owner)) || !/^\s*raise NotImplementedError\b/m.test(sourceOf(source, place))) continue
        // A short class is a place of its own, and so are the methods that are still empty.
        if (kindOf(owner) === 'class' && !method) continue
        if (spec.includes(path.slice(path.lastIndexOf('/') + 1)) || inSpec.has(name) || new RegExp(`: in ${name}$`, 'm').test(output)) add(path, place, 'def', 'is still empty')
      }
    }
  }
  const order = { set: 0, class: 1, def: 2 }
  return [...gaps.values()].sort((a, b) => order[a.kind] - order[b.kind])
}

/** Where every function and class of the project lives, for the names an edit forgets to import. */
export function homesOf(files: Files): Map<string, string> {
  const homes = new Map<string, string>()
  const twice = new Set<string>()
  for (const path of files.paths()) {
    if (!path.endsWith('.py') || isTest(path) || path === 'main.py') continue
    for (const name of namesIn(files.read(path) ?? '').keys()) {
      if (homes.has(name)) twice.add(name)
      homes.set(name, path)
    }
  }
  for (const name of twice) homes.delete(name)
  return homes
}

/** What a piece of code calls in the project: functions by name, and methods when only one class has a method of that name. */
export function callsIn(code: string, files: Files): { path: string; place: string }[] {
  const found = new Map<string, { path: string; place: string }[]>()
  for (const path of files.paths()) {
    if (!path.endsWith('.py') || isTest(path) || path === 'main.py') continue
    for (const [name, methods] of namesIn(files.read(path) ?? '')) {
      for (const [known, place] of [[name, name], ...methods.map((method) => [`.${method}`, `${name}.${method}`])]) found.set(known, [...(found.get(known) ?? []), { path, place }])
    }
  }
  const called = [...code.matchAll(/(\.?)\b([A-Za-z_]\w*)\s*\(/g)].map(([, dot, name]) => dot + name)
  return [...new Set(called)].flatMap((name) => {
    const at = found.get(name) ?? []
    return at.length === 1 ? at : []
  })
}
