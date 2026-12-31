/**
 * Carries a tool call to the browser that has the round open, and the answer
 * back. Nothing is stored on the way: a broadcast reaches whoever listens on
 * the round's channel right now, or nobody.
 */
import { RealtimeClient } from '@supabase/supabase-js'
import { EVENT, channelOf, readAnswer } from '../../src/lib/agent/wire'
import type { Call } from '../../src/lib/agent/wire'

export type Reply =
  | { state: 'answered'; text: string }
  /** The round has the call and is still on it, usually because the candidate is reading a diff. */
  | { state: 'waiting' }
  /** Nobody has this round open. */
  | { state: 'nobody' }

export interface Relay {
  ask(code: string, call: Call, waitMs: number, signal?: AbortSignal): Promise<Reply>
}

const CONNECT_MS = 8_000
/** A broadcast can be lost while a tab reconnects, so a call nobody has seen is sent again. A tab does the same call once. */
const AGAIN_MS = [1_500, 3_500]
const UNSEEN_MS = 6_000

export function supabaseRelay(url: string, anonKey: string): Relay {
  const endpoint = `${url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1`
  return {
    async ask(code, call, waitMs, signal) {
      const client = new RealtimeClient(endpoint, { params: { apikey: anonKey } })
      const timers: ReturnType<typeof setTimeout>[] = []
      const later = (ms: number, what: () => void) => timers.push(setTimeout(what, ms))
      const channel = client.channel(channelOf(code))
      try {
        return await new Promise<Reply>((resolve, reject) => {
          const gone = () => reject(new Error('The agent hung up.'))
          if (signal?.aborted) return gone()
          signal?.addEventListener('abort', gone, { once: true })
          let seen = false
          const mine = (payload: unknown) => (payload as { id?: unknown } | null)?.id === call.id
          const send = () => void channel.send({ type: 'broadcast', event: EVENT.call, payload: call })
          channel
            .on('broadcast', { event: EVENT.seen }, ({ payload }) => {
              if (mine(payload)) seen = true
            })
            .on('broadcast', { event: EVENT.answer }, ({ payload }) => {
              const answer = readAnswer(payload)
              if (answer?.id === call.id) resolve({ state: 'answered', text: answer.text })
            })
            .subscribe((status, error) => {
              if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') return reject(error ?? new Error(`The relay said ${status}.`))
              if (status !== 'SUBSCRIBED') return
              send()
              for (const ms of AGAIN_MS) later(ms, () => !seen && send())
              later(UNSEEN_MS, () => !seen && resolve({ state: 'nobody' }))
              later(waitMs, () => resolve({ state: seen ? 'waiting' : 'nobody' }))
            })
          later(CONNECT_MS, () => {
            if (channel.state !== 'joined') reject(new Error('The relay did not answer.'))
          })
        })
      } finally {
        for (const timer of timers) clearTimeout(timer)
        void client.disconnect()
      }
    },
  }
}
