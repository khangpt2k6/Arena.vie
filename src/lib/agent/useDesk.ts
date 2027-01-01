import { useEffect, useRef, useState } from 'react'
import { RealtimeClient } from '@supabase/supabase-js'
import { desktop } from '../desktop'
import { supabaseEndpoint } from '../supabase'
import type { Desk } from './desk'
import { EVENT, channelOf, codeOf, newCallId, readCall } from './wire'
import type { Caller } from './wire'

/** Whether an agent can reach a round here at all. A copy of the site without Supabase has no relay, and the desktop app is one itself. */
export const canBringAgent = supabaseEndpoint !== null || desktop !== undefined

export type Link =
  | 'connecting'
  /** Calls arrive here. */
  | 'open'
  /** The connection dropped. It is tried again on its own. */
  | 'lost'
  /** The same round was opened in another tab, and calls go there now. */
  | 'elsewhere'

/**
 * Listens for calls under a round's code and hands them to the desk. The
 * channel is a public one with an unguessable name, so it works signed out,
 * and nothing about the account goes over it.
 */
export function useDesk(code: string, desk: Desk, onCaller: (by: Caller) => void): { link: Link; takeOver: () => void } {
  const [link, setLink] = useState<Link>('connecting')
  const [turn, setTurn] = useState(0)
  const caller = useRef(onCaller)
  caller.current = onCaller

  useEffect(() => {
    if (!supabaseEndpoint) return
    const { url, anonKey } = supabaseEndpoint
    const tab = newCallId()
    let left = false
    setLink('connecting')
    // The heartbeat runs in a worker. The person is in their terminal while the
    // agent works, and a browser slows the timers of a page nobody looks at.
    const client = new RealtimeClient(`${url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1`, { params: { apikey: anonKey }, worker: true })
    const channel = client.channel(channelOf(code))
    const send = (event: string, payload: Record<string, unknown>) => {
      if (!left) void channel.send({ type: 'broadcast', event, payload })
    }
    channel
      .on('broadcast', { event: EVENT.call }, ({ payload }) => {
        const call = readCall(payload)
        if (!call || left) return
        send(EVENT.seen, { id: call.id })
        caller.current(call.by)
        void desk.take(call).then((text) => send(EVENT.answer, { id: call.id, text }))
      })
      .on('broadcast', { event: EVENT.here }, ({ payload }) => {
        if ((payload as { tab?: unknown } | null)?.tab === tab || left) return
        left = true
        setLink('elsewhere')
        void client.disconnect()
      })
      .subscribe((status) => {
        if (left) return
        if (status !== 'SUBSCRIBED') return setLink('lost')
        setLink('open')
        send(EVENT.here, { tab })
      })
    return () => {
      left = true
      void client.disconnect()
    }
  }, [code, desk, turn])

  // An agent the desktop app started calls it directly, with or without a connection.
  useEffect(
    () =>
      desktop?.onCall(({ code: typed, call: payload }) => {
        const call = readCall(payload)
        if (!desktop || !call || codeOf(typed) !== code) return
        desktop.seen(call.id)
        caller.current(call.by)
        void desk.take(call).then((text) => desktop?.answer(call.id, text))
      }),
    [code, desk],
  )

  return { link: desktop && link !== 'elsewhere' ? 'open' : link, takeOver: () => setTurn((count) => count + 1) }
}
