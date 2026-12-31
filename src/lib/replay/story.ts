/** A verdict in words. Every sentence is counted from the tests, so none of it is an opinion. */
import type { Replay } from './types'
import type { CallVerdict, HandVerdict, Verdict } from './verdict'

/** Whose round it is: the reader's own, or one that was shared with them. */
export type Voice = 'you' | 'they'

const WORDS = {
  you: { they: 'you', They: 'You', them: 'you', Their: 'Your' },
  they: { they: 'they', They: 'They', them: 'them', Their: 'Their' },
} as const

const some = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

export const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** m:ss since the round began. */
export function clockOf(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function spell(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000))
  return seconds < 90 ? `${seconds} s` : `${Math.round(seconds / 60)} min`
}

function callStory(verdict: CallVerdict, visible: ReadonlySet<string>, voice: Voice): string {
  const { gained, lost, failing } = verdict
  const { they } = WORDS[voice]
  const hidden = failing.filter((test) => !visible.has(test)).length
  switch (verdict.mark) {
    case 'brilliant':
      return `Every test ${they} could see was fine with it. ${hidden ? `${some(hidden, 'hidden test')} would have failed.` : 'It was still wrong.'}`
    case 'catch':
      return lost.length ? `It would have broken ${some(lost.length, 'test')} that ${lost.length === 1 ? 'was' : 'were'} passing.` : 'It was wrong, and the visible tests said so.'
    case 'good':
      return gained.length ? `${some(gained.length, 'more test')} ${gained.length === 1 ? 'passes' : 'pass'} with it.` : 'No test moves yet, and nothing in it is wrong.'
    case 'missed':
      return gained.length ? `It was right. ${some(gained.length, 'more test')} would have passed.` : 'It was right. Nothing in it needed changing.'
    case 'mistake':
      return `${gained.length ? `${some(gained.length, 'test')} turned green, so it looked done. ` : ''}${
        hidden ? `${some(hidden, 'hidden test')} still ${hidden === 1 ? 'fails' : 'fail'} because of it.` : `It has a bug the tests ${they} could see do not show.`
      }`
    case 'blunder':
      return `${some(lost.length, 'test')} that passed before ${lost.length === 1 ? 'fails' : 'fail'} now.`
    case 'quiet':
      return 'It moved no test.'
  }
}

function handStory({ gained, lost, broken }: HandVerdict, voice: Voice): string {
  const { they, Their } = WORDS[voice]
  if (broken) return `A file did not parse when ${they} stopped here, so its tests could not run.`
  if (gained.length && lost.length) return `${some(gained.length, 'test')} fixed, ${some(lost.length, 'test')} broken.`
  if (gained.length) return `${Their} own edit fixed ${some(gained.length, 'test')}.`
  if (lost.length) return `${Their} own edit broke ${some(lost.length, 'test')}.`
  return `${Their} own edit. No test moved.`
}

export function storyOf(verdict: Verdict, visible: ReadonlySet<string>, voice: Voice = 'you'): string {
  if (verdict.kind === 'call') return callStory(verdict, visible, voice)
  if (verdict.kind === 'hand') return handStory(verdict, voice)
  const { passed, total } = verdict.moment
  return passed === total ? `All ${total} tests pass.` : `${passed} of ${total} tests pass.`
}

/** What the player did about a diff before moving on. */
export function habitStory({ moment, habits, checked }: CallVerdict, voice: Voice = 'you'): string {
  const { they, They } = WORDS[voice]
  if (moment.auto) return `Auto-edit was on, so ${they} never saw it.`
  const did = [
    habits.ran ? `ran the tests${habits.ran > 1 ? ` ${habits.ran} times` : ''}` : '',
    habits.opened.length ? `opened ${habits.opened.slice(0, 2).map(basename).join(' and ')}${habits.opened.length > 2 ? ` and ${habits.opened.length - 2} more` : ''}` : '',
    habits.edited ? 'edited by hand' : '',
    habits.asked ? 'asked the chat' : '',
  ].filter(Boolean)
  const all = did.length > 1 ? `${did.slice(0, -1).join(', ')} and ${did.at(-1)}` : did[0]
  const time = `On screen for ${spell(moment.ms)}.`
  if (all) return `${time} ${They} ${all}.`
  return checked === false ? `${time} ${They} merged it without checking anything.` : time
}

/** What to call the agent of a round in the middle of a sentence. */
export const agentOf = ({ agent, by }: Pick<Replay, 'agent' | 'by'>) => (agent === 'live' ? (by ?? 'the agent') : 'Rook')

/** The round in one sentence. */
export function headlineOf(verdicts: readonly (Verdict | null)[], round: Pick<Replay, 'agent' | 'by'>, voice: Voice = 'you'): string {
  const { they, They, them } = WORDS[voice]
  const calls = verdicts.filter((entry): entry is CallVerdict => entry?.kind === 'call')
  const count = (...marks: CallVerdict['mark'][]) => calls.filter((call) => marks.includes(call.mark)).length
  const caught = count('brilliant', 'catch')
  const shipped = count('mistake', 'blunder')
  const missed = count('missed')
  const who = agentOf(round)
  if (calls.length === 0) return voice === 'you' ? 'You wrote this one yourself.' : 'Written without an agent.'
  if (caught + shipped === 0) return missed ? `${They} turned down ${missed === 1 ? 'an edit that was' : `${missed} edits that were`} right.` : `Every edit ${they} merged was right.`
  if (shipped === 0) return caught === 1 ? `${They} caught the bug ${who} wrote.` : `${They} caught all ${caught} bugs ${who} wrote.`
  if (caught === 0) return shipped === 1 ? `One bug got past ${them}.` : `${shipped} bugs got past ${them}.`
  return `${They} caught ${caught} of ${caught + shipped} bugs.`
}
