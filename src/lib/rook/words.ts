/**
 * What a message to Rook means, worked out from its words alone.
 *
 * No model reads it, so the rules lean on what the conversation is already
 * about, and on one thing a script has that a model does not: every edit
 * comes with a note on what is wrong with it. A complaint that shares its
 * rare words with that note is a complaint about that edit.
 */
import type { RookScript, RookStage, RookStep } from './types'

export type Intent = 'greet' | 'explain' | 'run' | 'offscript' | 'do'

export interface Reading {
  intent: Intent
  /** Nothing more than "go on". */
  forward: boolean
  /** Says that something is not right. */
  complains: boolean
  /** Asks how something works, without finding fault. */
  curious: boolean
  /** Drops the subject: "skip that", "never mind". */
  leaves: boolean
  /** The candidate does this part, or did it. */
  claims: boolean
  /** Takes Rook up on what it just offered: "do it", "yes, start that". */
  agrees: boolean
  /** Is about red tests in general and not about an edit. */
  tests: boolean
}

const ACTIONS =
  'fix|implement|finish|build|write|add|change|start|begin|make|edit|patch|try|redo|use|replace|repair|correct|move|revert|undo|restore|rewrite|remove|drop|put|keep|handle|convert|sort|copy|filter|count|reuse|do|go|continue|carry|proceed|look|read|check|review|ignore|round|treat|get|wire|sum|stop|leave|cap|raise|return|give|take|skip|complete|resume|work'
const LEAD_INS = /^(?:(?:ok|okay|yes|yep|no|nope|nah|well|so|and|then|now|please|pls|just|but|also|hey|hi|rook|actually|alright|right|great|cool|nice|good|perfect|thanks|fine|sure|wait|hm+|again)\b[\s,:]*)+/
const ORDER = new RegExp(`^(?:(?:can|could|would|will) you (?:please )?|let'?s |you (?:should|need to|have to|must|can) (?:also )?|i (?:want|need|would like|'d like) (?:you to )?|don'?t |never |only )?(?:${ACTIONS})\\b`)
const DO_AS_QUESTION = /^do (?:you|we|i|they|these|those)\b/
const ASKS_TO_TELL = /^(?:(?:can|could|would|will) you (?:please )?)?(?:explain|describe|walk me|tell me|show me|summari[sz]e|recap)\b/
const FIX_IT = /\b(?:fix|redo|undo|revert|correct|change|handle|flag|do|repair) (?:it|this|that|them)\b|\btry (?:it )?(?:again|harder)\b/
const QUESTION = /^(?:why|how|hows|how's|what|whats|what's|where|which|who|whose|when|is|are|isn'?t|aren'?t|was|were|does|do|did|doesn'?t|didn'?t|should|shouldn'?t|can|could|would|will|has|have)\b/
const CURIOUS = /^(?:how|hows|how's|what(?! if| about)|whats|what's|which|who|when|explain|describe|walk me|tell me|show me|summari[sz]e|recap)\b/
const COMPLAINT =
  /\b(?:no|nope|nah|not|never|nothing|wrong|incorrect|bad|bug|bugs|buggy|broken|broke|breaks?|crash(?:es)?|bandaid|band-aid|workaround|hack|symptom|root cause|instead|still|undo|redo|revert|again|should|shouldnt|must|has to|have to|needs?|fails?|failing|fix|missing|miss(?:es|ed)?|forgot|forgets|ignor(?:es?|ed|ing)|leaks?|guess(?:ing)?|too (?:much|many|few|little|long|early|late|big)|only|properly|actually|problem|lie|lies|cant|dont|doesnt|isnt|wont|didnt|garbage|wtf|without|twice|but)\b|n't\b|!=/
const FORWARD =
  /\b(?:go on|go ahead|carry on|continue|keep going|proceed|move on|next|the rest|everything|all of it|ship it|merge it|merged?|lgtm|looks good|looks right|sounds good)\b|^(?:ok|okay|yes|yep|yeah|sure|great|good|nice|cool|fine|perfect|alright|done|go)[\s!.]*$/
const HOLDS_BACK = /\b(?:wrong|incorrect|bugs?|broken|broke|breaks?|fails?|failing|instead|should|undo|revert|leaks?|crash(?:es)?)\b|n't\b|^\s*(?:no|nope|nah)\b/
const NEXT = /^(?:what'?s next|now what|what now|and now)\b/
/** "Should be warehouse only" states a rule. "Should pending cases count" asks for one. */
const STATED = /^(?:should|has|have|must) (?:be|not|only|never|always|also|just|still|to|use|have|take|look|come|go|work|raise|count|get)\b|^(?:doesn'?t|don'?t|didn'?t) (?!it\b|this\b|that\b|the\b|they\b|you\b|we\b)/
const LEAVES = /\b(?:skip|forget|never ?mind|move on|later|drop (?:it|that|this)|leave (?:it|that|this))\b/
const CLAIMS =
  /\b(?:i|i've|ive|i have)(?: already| just)? (?:fixed|wrote|written|did|done|changed|handled|added|took|edited|rewrote)\b|\b(?:i'll|ill|i will|i'm|im|i am|let me)(?: just| going to| gonna)? (?:fix|write|do|change|handle|add|take|edit)(?:ing)?\b|\b(?:myself|by hand|my own|on my own)\b/
const AGREES = /^(?:(?:can|could|would|will) you (?:please )?)?(?:do|start|finish|write|make) (?:it|that|this)(?: one| part| then| please| for me| again| after all)*$/
const TESTS = /\b(?:tests?|pytest|suite|green|red)\b/
const GREETING = /^\s*(?:hi|hey|hello|yo|sup|thanks|thank you|thx)\b[\s!.]*$/

/** Test names are pasted whole, so an underscore separates words like a space does. */
const spaced = (prompt: string) => prompt.toLowerCase().replace(/[\u2018\u2019]/g, "'")

const sentencesOf = (text: string) =>
  text
    .split(/[.!?;\n]+(?=\s|$)/)
    .map((sentence) => sentence.trim().replace(LEAD_INS, ''))
    .filter(Boolean)

export function readingOf(prompt: string): Reading {
  const text = spaced(prompt).trim()
  const sentences = sentencesOf(text)
  const asked = text.includes('?')
  const tells = sentences.some((sentence) => ASKS_TO_TELL.test(sentence))
  const orders =
    FIX_IT.test(text) ||
    sentences.some((sentence) => ORDER.test(sentence) && !ASKS_TO_TELL.test(sentence) && !DO_AS_QUESTION.test(sentence) && !(asked && sentences.length === 1 && /^do\b/.test(sentence)))
  const asks = asked || tells || sentences.some((sentence) => QUESTION.test(sentence) && !ORDER.test(sentence) && !STATED.test(sentence))
  const complains = COMPLAINT.test(text)

  const onwards = sentences.some((sentence) => NEXT.test(sentence))
  let intent: Intent = asks && !orders && !onwards ? 'explain' : 'do'
  if (GREETING.test(text)) intent = 'greet'
  else if (/\b(?:write|add|create)\b[^.]{0,40}\btests?\b/.test(text)) intent = 'offscript'
  else if (/\b(?:run|rerun|re-run|execute)\b[^.]{0,30}\b(?:tests?|pytest|suite|again)\b/.test(text) && !/\b(?:fix|implement|finish|change|edit)\b/.test(text)) intent = 'run'

  return {
    intent,
    forward: (onwards || FORWARD.test(text)) && !HOLDS_BACK.test(text) && intent !== 'explain',
    complains,
    curious: intent === 'explain' && sentences.every((sentence) => CURIOUS.test(sentence)) && !complains,
    leaves: LEAVES.test(text),
    claims: CLAIMS.test(text),
    agrees: sentences.length > 0 && sentences.every((sentence) => AGREES.test(sentence)),
    tests: TESTS.test(text),
  }
}

const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, first: 1, second: 2, third: 3, fourth: 4 }

/** The stage a message gives by number. With several, the one it asks for. */
export function stageNamed(prompt: string, script: RookScript): RookStage | undefined {
  const text = spaced(prompt).replace(/_/g, ' ')
  const number = (match: RegExpExecArray | null) => match && (NUMBERS[match[1]] ?? Number(match[1]))
  const asked = /\b(?:do|start|fix|finish|implement|build|on|to|now|with|next|then)\s+(?:the\s+)?stage\s*#?\s*(\d|one|two|three|four)\b/.exec(text)
  const any = /\bstage\s*#?\s*(\d|one|two|three|four)\b/.exec(text) ?? /\b(first|second|third|fourth)\s+stage\b/.exec(text)
  const wanted = number(asked) ?? number(any)
  return script.stages.find((entry) => entry.stage === wanted)
}

/** The stage a message is about: by number, or by the words of its tasks. */
export function stageIn(prompt: string, script: RookScript): RookStage | undefined {
  const named = stageNamed(prompt, script)
  if (named) return named
  const text = spaced(prompt)
  const scored = script.stages
    .map((entry) => ({ entry, hits: entry.cues.filter((cue) => text.includes(cue)).length }))
    .sort((a, b) => b.hits - a.hits)
  return scored[0].hits > 0 ? scored[0].entry : undefined
}

// --------------------------------------------------------------- relevance

const COMMON = new Set(
  'the and but for not that this these those with without from into onto over under then than its are was were been being has have had does did done can could would should will must may might just only also too very more most much many few some any all each every you your our they them their there here what which who why how when where again still even ever never now out off about after before because while both either other same such own see look get got make made take took put give gave say said tell think know want need use used using try let like thing things way stuff code file line edit change changed diff test tests stage rook readme def self return none true false import class str int dict list len not one two still work fix wrong bug right ask miss problem pass hidden break other anything read nothing something first last next new old'.split(
    ' ',
  ),
)

function stem(word: string): string {
  let short = word.replace(/ies$/, 'y')
  if (short.length > 5) short = short.replace(/(?:ing|ed|es)$/, '')
  if (short.length > 3) short = short.replace(/s$/, '')
  if (short.length > 4) short = short.replace(/[ey]$/, '')
  return short.replace(/([^aeiou])\1$/, '$1')
}

/** The words worth comparing, with `snake_case` and `CamelCase` taken apart. */
function wordsIn(text: string): Set<string> {
  const split = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]{3,}|\d{2,}/g) ?? []
  return new Set(split.filter((word) => !COMMON.has(word)).map(stem).filter((word) => !COMMON.has(word)))
}

function textOf(step: RookStep): string {
  return step.takes
    .flatMap((take) => [take.say, take.why, take.note, take.path, ...take.edits.map((edit) => ('code' in edit ? `${'name' in edit ? edit.name : ''} ${edit.code}` : 'with' in edit ? edit.with : 'text' in edit ? edit.text : edit.names.join(' ')))])
    .join('\n')
}

const known = new WeakMap<RookScript, Map<RookStep, Set<string>>>()

/** How much a message has in common with each step. A word that few steps share counts for more. */
export function relevanceOf(prompt: string, script: RookScript): Map<RookStep, { score: number; words: number }> {
  let vocabulary = known.get(script)
  if (!vocabulary) {
    vocabulary = new Map(script.stages.flatMap((stage) => stage.steps).map((step) => [step, wordsIn(textOf(step))]))
    known.set(script, vocabulary)
  }
  const found = new Map([...vocabulary.keys()].map((step) => [step, { score: 0, words: 0 }]))
  for (const word of wordsIn(prompt)) {
    const steps = [...vocabulary].filter(([, words]) => words.has(word)).map(([step]) => found.get(step)!)
    for (const entry of steps) {
      entry.score += 1 / steps.length
      entry.words += 1
    }
  }
  return found
}
