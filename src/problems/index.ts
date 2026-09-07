import { dateRange } from './classic/date-range'
import { elevatorSystem } from './classic/elevator-system'
import { expenseSplitter } from './classic/expense-splitter'
import { lruCache } from './classic/lru-cache'
import { meetingScheduler } from './classic/meeting-scheduler'
import { moneyValueObject } from './classic/money-value-object'
import { parkingLot } from './classic/parking-lot'
import { rateLimiter } from './classic/rate-limiter'
import { shoppingCart } from './classic/shopping-cart'
import { textEditorUndo } from './classic/text-editor-undo'
import { bankingSystem } from './icf/banking-system'
import { fileHostingService } from './icf/file-hosting-service'
import { inMemoryDatabase } from './icf/in-memory-database'
import { overheatController } from './icf/overheat-controller'
import { adapterPaymentGateways } from './patterns/adapter-payment-gateways'
import { builderHttpRequest } from './patterns/builder-http-request'
import { chainExpenseApproval } from './patterns/chain-expense-approval'
import { compositeFileTree } from './patterns/composite-file-tree'
import { decoratorCoffeeOrder } from './patterns/decorator-coffee-order'
import { factoryNotificationChannels } from './patterns/factory-notification-channels'
import { middlewarePipeline } from './patterns/middleware-pipeline'
import { observerStockTicker } from './patterns/observer-stock-ticker'
import { stateVendingMachine } from './patterns/state-vending-machine'
import { strategyShippingQuotes } from './patterns/strategy-shipping-quotes'
import { TOPIC_GROUPS } from './types'
import type { Category, Difficulty, Problem, TopicGroup, TopicGroupId } from './types'

/** Display order on the problem list. Keep easier entry points near the top. */
export const problems: Problem[] = [
  shoppingCart,
  moneyValueObject,
  dateRange,
  observerStockTicker,
  strategyShippingQuotes,
  decoratorCoffeeOrder,
  compositeFileTree,
  builderHttpRequest,
  factoryNotificationChannels,
  chainExpenseApproval,
  adapterPaymentGateways,
  middlewarePipeline,
  lruCache,
  parkingLot,
  rateLimiter,
  meetingScheduler,
  expenseSplitter,
  textEditorUndo,
  elevatorSystem,
  stateVendingMachine,
  inMemoryDatabase,
  fileHostingService,
  bankingSystem,
  overheatController,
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

/** The roadmap, in reading order, with the problems that sit in each group. */
export const groupedProblems: { group: TopicGroup; problems: Problem[] }[] = TOPIC_GROUPS.map(
  (group) => ({
    group,
    problems: problems.filter((problem) => problem.group === group.id),
  }),
)

export const allGroupIds: TopicGroupId[] = TOPIC_GROUPS.map((group) => group.id)

export * from './types'
