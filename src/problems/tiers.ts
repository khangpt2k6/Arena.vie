import type { Problem } from './types'

/**
 * Problems an SWE intern loop rarely asks, hidden from the default list.
 *
 * Researched 2026-09-27 against intern interview formats: big tech online
 * assessments are mostly data structures and algorithms, CodeSignal's
 * multi-level assessment reuses a few prompts (banking, in-memory database,
 * file storage, text editor), and practical rounds (Stripe Bug Squash and
 * Integration, Plaid) reward reading code, pagination, retries and
 * idempotency. Named design pattern drills, niche simulations, resilience
 * patterns and LLM tooling almost never come up for interns, so they sit
 * here. They stay one toggle away, with progress kept.
 *
 * This is about how often a problem is asked, not how hard it is. The
 * Advanced difficulty is a separate thing (`Difficulty` in types.ts).
 */
export const RARELY_ASKED: ReadonlySet<string> = new Set([
  // Textbook pattern drills
  'factory-notification-channels',
  'template-report-export',
  'chain-expense-approval',
  'decorator-coffee-order',
  'adapter-payment-gateways',
  'builder-http-request',
  'middleware-pipeline',
  'event-bus',
  'state-vending-machine',
  // Senior leaning object design
  'atm-cash-dispenser',
  'money-value-object',
  'elevator-system',
  'expense-splitter',
  'rate-limiter',
  // Niche simulations
  'traffic-light-intersection',
  'overheat-prevention-controller',
  'build-scheduler',
  // Resilience and LLM tooling
  'structured-extraction',
  'circuit-breaker',
  'rate-limited-uploader',
  'tool-calling-agent',
  // The hardest of each sandbox set
  'debug-task-scheduler',
  'checkout-discount-rules',
])

export function isRarelyAsked(problem: Pick<Problem, 'slug'>): boolean {
  return RARELY_ASKED.has(problem.slug)
}
