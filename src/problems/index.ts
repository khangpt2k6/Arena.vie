import { overheatController } from './icf/overheat-controller'
import { factoryNotificationChannels } from './patterns/factory-notification-channels'
import { observerStockTicker } from './patterns/observer-stock-ticker'
import { stateVendingMachine } from './patterns/state-vending-machine'
import { strategyShippingQuotes } from './patterns/strategy-shipping-quotes'
import type { Category, Difficulty, Problem } from './types'

export const problems: Problem[] = [
  overheatController,
  observerStockTicker,
  strategyShippingQuotes,
  factoryNotificationChannels,
  stateVendingMachine,
]

export const problemsBySlug = new Map(problems.map((problem) => [problem.slug, problem]))

export function getProblem(slug: string): Problem | undefined {
  return problemsBySlug.get(slug)
}

export const allTopics: string[] = [
  ...new Set(problems.flatMap((problem) => problem.topics)),
].sort((a, b) => a.localeCompare(b, 'vi'))

export const allCategories: Category[] = ['icf', 'classic', 'pattern']

export const allDifficulties: Difficulty[] = ['Easy', 'Medium', 'Hard']

export * from './types'
