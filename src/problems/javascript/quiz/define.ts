import type { CompanyTag, Difficulty, Problem } from '../../types'
import outputs from './outputs.json'

/**
 * What one output quiz authors. Everything else a Problem needs is the same
 * for every quiz, so it is filled in here.
 */
export interface QuizDefinition {
  slug: string
  title: string
  difficulty: Difficulty
  budgetMinutes: number
  companies?: CompanyTag[]
  category: 'javascript'
  group: 'javascript'
  /** What the quiz is about, in a few words. Shown on the page. */
  topic: string
  topics: string[]
  summary: string
  snippet: string
  /** Why it prints what it prints, as HTML. */
  explanation: string
  hints: string[]
}

const STORED: Record<string, string> = outputs

const description = (topic: string) => `
<p>What does this code output by <code>console.log</code>? Type one line per
log, in order.</p>
<p class="note">Topic: ${topic}. A practice question in an area HubSpot's
frontend JavaScript round is reported to cover (console.log output questions,
closures, <code>this</code>, prototypes, spread and rest, a little async). It
is not a leaked question.</p>
`

/** The answer stored for a slug. Empty until `npm run gen-quiz` has run. */
export function storedOutput(slug: string): string {
  return STORED[slug] ?? ''
}

export function defineQuiz(definition: QuizDefinition): Problem {
  const { snippet, explanation, topic, ...rest } = definition
  return {
    ...rest,
    oopFocus: [],
    description: description(topic),
    levels: [],
    editorial: explanation,
    starter: {},
    runner: {},
    reference: {},
    loadTests: async () => [],
    quiz: { snippet: snippet.replace(/\r\n/g, '\n').replace(/\s+$/, ''), expected: storedOutput(definition.slug), explanation },
  }
}
