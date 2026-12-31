import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { PullRequest } from '../components/queue/PullRequest'
import type { Answer } from '../components/queue/PullRequest'
import { Stack, useStack } from '../components/queue/Stack'
import { dayOf, longDate } from '../lib/queue/daily'
import { START, rateAnswer } from '../lib/queue/rating'
import { dress } from './dress'
import { Host } from './host'
import type { HostContext, ToolResult } from './host'
import { keep, nameOf, recall } from './memory'
import type { Kept } from './memory'
import { contextOf, questionAbout } from './story'
import type { Made } from './story'
import { SITE, readDealt } from './wire'
import type { Dealt, NextArgs } from './wire'

/** A host answers the handshake at once. A page opened on its own has nobody to answer. */
const HANDSHAKE_MS = 10_000

/** Fewer unchanged lines than this are not worth folding away: they take about as much room as saying so. */
const LONG_RUN = 8

const textOf = ({ content }: ToolResult): string => content?.find(({ type }) => type === 'text')?.text ?? ''

/** For what the card can do without: a host that says no to it changes nothing on the screen. */
const quietly = (asked: Promise<unknown>): void => void asked.catch(() => {})

/** The daily goes by the calendar of whoever plays it, and the server had to guess which day that is. */
async function onTheirCalendar(host: Host, dealt: Dealt): Promise<Dealt> {
  if (dealt.guessedAt === undefined || !host.allowed.serverTools) return dealt
  const day = dayOf(new Date(dealt.guessedAt))
  if (day === dealt.day) return dealt
  try {
    const result = await host.callTool('daily_pull_request', { date: day })
    const theirs = readDealt(result._meta)
    if (!theirs) return dealt
    quietly(host.tellModel(`It is ${longDate(day)} where the person is, so the card shows that day's pull request and not the one above.\n\n${textOf(result)}`))
    return theirs
  } catch {
    return dealt
  }
}

function Waiting() {
  return (
    <div className="q-frame c-waiting" role="status" aria-label="Getting the pull request">
      <div className="q-pr" aria-hidden="true">
        {[34, 78, 92, 61].map((width) => (
          <i key={width} style={{ width: `${width}%` }} />
        ))}
        <span />
      </div>
    </div>
  )
}

function Lost() {
  return (
    <div className="q-frame">
      <div className="q-pr c-lost">
        <p>The pull request did not get here.</p>
        <a className="q-btn q-merge" href={`${SITE}/queue`} target="_blank" rel="noreferrer">
          Open the merge queue
        </a>
      </div>
    </div>
  )
}

const Wider = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.500 2.500h4v4M13.500 2.500 9 7M6.500 13.500h-4v-4M2.500 13.500 7 9" />
  </svg>
)

/** Whether there is more on the sheet than fits. */
function useOverflow(box: RefObject<HTMLElement | null>, dealt: Dealt): boolean {
  const [isOver, setOver] = useState(false)
  useEffect(() => {
    const sheet = box.current?.querySelector('.q-turn:not([data-leaving]) .q-pr')
    if (!sheet) return
    const watcher = new ResizeObserver(() => setOver(sheet.scrollHeight > sheet.clientHeight + 1))
    for (const part of [sheet, ...sheet.children]) watcher.observe(part)
    return () => watcher.disconnect()
  }, [box, dealt])
  return isOver
}

interface Start {
  name: string
  /** Where somebody left off, or the one that has just come. */
  game: Kept
}

/** Pull requests, one after the other, for as long as somebody wants the next one. */
function Game({ host, context, name, game }: Start & { host: Host; context: HostContext }) {
  const [{ dealt, made, past }, setGame] = useState(game)
  const stack = useStack(() => dealt)
  const [asking, setAsking] = useState(false)
  const [trouble, setTrouble] = useState('')
  const { allowed } = host

  const go = (now: Kept) => {
    setGame(now)
    setTrouble('')
    keep(host, name, now)
  }
  const answer = ({ verdict, line, score, ms }: Answer) => {
    const call: Made = { verdict, ...(line === undefined ? {} : { line }), score, ms }
    go({ dealt, made: call, past })
    quietly(host.tellModel(contextOf(dealt.puzzle, call, past)))
  }
  const next = async () => {
    if (asking || !made) return
    setAsking(true)
    setTrouble('')
    try {
      const { id, title, rating } = dealt.puzzle
      const all = [...past, { id, title, rating, score: made.score }]
      const player = all.reduce((so, one) => rateAnswer(so, one.rating, one.score), START)
      const args: NextArgs = { seen: all.map((one) => one.id), rating: Math.round(player.rating) }
      const result = await host.callTool('next_pull_request', args)
      const another = readDealt(result._meta)
      if (!another) return setTrouble(textOf(result) || 'There was no next one.')
      stack.deal(another, made.verdict)
      go({ dealt: another, past: all })
      quietly(host.tellModel(`${contextOf(dealt.puzzle, made, past)}\n\nThe card has moved on to this one, not judged yet:\n\n${textOf(result)}`))
    } catch {
      setTrouble('The next one did not come. Try again.')
    } finally {
      setAsking(false)
    }
  }
  const talk = async () => {
    if (!made) return
    setTrouble('')
    if (!(await host.say(questionAbout(dealt.puzzle, made)).catch(() => false))) setTrouble('The chat did not take it. Ask there yourself.')
  }
  const site = () => quietly(host.open(`${SITE}/queue`))

  const isFull = context.displayMode === 'fullscreen'
  const canGrow = !isFull && context.availableDisplayModes?.includes('fullscreen')
  const [isStuck, setStuck] = useState(false)
  const grow = () => void host.show('fullscreen').then((did) => setStuck(!did), () => setStuck(true))
  // On a phone a swipe scrolls the chat and never the card, so what is cut off there cannot be read there.
  const box = useRef<HTMLDivElement>(null)
  const isOver = useOverflow(box, dealt)
  const isPhone = context.platform === 'mobile' || matchMedia('(pointer: coarse)').matches
  const isCut = isPhone && isOver && !made && canGrow && !isStuck
  const judged = past.length + (made ? 1 : 0)
  const right = past.filter(({ score }) => score > 0).length + (made && made.score > 0 ? 1 : 0)
  return (
    <div ref={box} className="c-game" data-cut={isCut}>
      <header className="c-top">
        <p>{dealt.day ? `Daily, ${longDate(dealt.day)}` : 'From the merge queue'}</p>
        {allowed.openLinks && (
          <button type="button" onClick={site}>
            Arena.vie
          </button>
        )}
        {canGrow && (
          <button type="button" aria-label="Open it full screen" onClick={grow}>
            <Wider />
          </button>
        )}
      </header>
      <Stack stack={stack} behind={0}>
        {({ puzzle }, isUp) => (
          <PullRequest puzzle={puzzle} answered={puzzle.id === game.dealt.puzzle.id ? game.made : undefined} onAnswer={answer} keys={isUp} folded={!isFull && LONG_RUN}>
            <p className="q-standing" role="status">
              {trouble ||
                (judged > 1 && (
                  <>
                    <b>{right}</b> of {judged} right
                  </>
                ))}
            </p>
            {allowed.message && (
              <button type="button" className="c-talk" onClick={() => void talk()}>
                Talk it over
              </button>
            )}
            {allowed.serverTools ? (
              <button type="button" data-next className="q-go" aria-disabled={asking} onClick={() => void next()}>
                {asking ? 'On its way' : 'Next one'}
              </button>
            ) : (
              allowed.openLinks && (
                <button type="button" data-next className="q-go" onClick={site}>
                  More on Arena.vie
                </button>
              )
            )}
          </PullRequest>
        )}
      </Stack>
      {isCut && (
        <div className="c-more">
          <button type="button" className="q-btn q-merge" onClick={grow}>
            Read all of it
          </button>
        </div>
      )}
    </div>
  )
}

/** A pull request in the middle of a chat: the same one as on the site, with the chat to talk about it. */
export function Card() {
  const [context, setContext] = useState<HostContext>({})
  const [start, setStart] = useState<Start | 'lost' | null>(null)
  const host = useRef<Host>(null)

  useEffect(() => {
    let live = true
    /** A chat that has given up on the call may still send its result. Nothing takes the place of a card that is up. */
    const begin = (next: Start | 'lost') => live && setStart((now) => (now === null || now === 'lost' ? next : now))
    const here = new Host({
      onContext: (next) => {
        dress(next)
        if (live) setContext(next)
      },
      onResult: async ({ _meta }) => {
        const dealt = readDealt(_meta)
        if (!dealt) return begin('lost')
        const name = nameOf(here, dealt)
        begin({ name, game: recall(here, name) ?? { dealt: await onTheirCalendar(here, dealt), past: [] } })
      },
      onCancelled: () => begin('lost'),
    })
    host.current = here
    here.connect(HANDSHAKE_MS).catch(() => begin('lost'))
    return () => {
      live = false
      here.close()
    }
  }, [])

  return <main className="c-card">{start === null ? <Waiting /> : start === 'lost' ? <Lost /> : <Game host={host.current!} context={context} {...start} />}</main>
}
