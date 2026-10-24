import type { PostHog } from 'posthog-js'

/*
 * Product analytics through PostHog, and nothing at all when VITE_POSTHOG_KEY
 * is not set: no network, no storage, `track` is a no-op. A visitor who sends
 * Do Not Track gets the same nothing.
 *
 * The library is a dynamic import so it never weighs on the first paint.
 * Events fired before it arrives wait in a queue and go out once it does.
 *
 * Deliberately small: page views and a handful of named events. No
 * autocapture and no session recording, so typed code and form contents are
 * never sent anywhere.
 */

type Props = Record<string, string | number | boolean | null | undefined>

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com'

let client: PostHog | null = null
let queue: [string, Props | undefined][] = []
let started = false

function optedOut(): boolean {
  try {
    return navigator.doNotTrack === '1' || (window as { doNotTrack?: string }).doNotTrack === '1'
  } catch {
    return false
  }
}

export function initAnalytics(): void {
  if (started || !KEY || optedOut()) return
  started = true
  void import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(KEY, {
        api_host: HOST,
        // Client side routing, so a page view is a history change, not a load.
        capture_pageview: 'history_change',
        capture_pageleave: true,
        autocapture: false,
        disable_session_recording: true,
        persistence: 'localStorage',
        person_profiles: 'identified_only',
      })
      client = posthog
      for (const [event, props] of queue) posthog.capture(event, props)
      queue = []
    })
    .catch(() => {
      // Blocked by an extension or offline. Analytics is never worth an error.
      started = false
      queue = []
    })
}

export function track(event: string, props?: Props): void {
  if (!KEY || !started) return
  if (client) client.capture(event, props)
  else queue.push([event, props])
}
