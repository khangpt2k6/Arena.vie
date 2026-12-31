import { BIG_LOOPS } from './big'
import { DATA_LOOPS } from './data'
import { FINANCE_LOOPS } from './finance'
import { FINTECH_LOOPS } from './fintech'
import { PLATFORM_LOOPS } from './platform'
import { PRODUCT_LOOPS } from './product'
import type { CompanyLoop } from './types'

/** Every company's interview, as far as public reports and the company itself describe it. */
export const LOOPS: CompanyLoop[] = [...BIG_LOOPS, ...PLATFORM_LOOPS, ...PRODUCT_LOOPS, ...DATA_LOOPS, ...FINTECH_LOOPS, ...FINANCE_LOOPS]

export const loopOf = (company: string): CompanyLoop | undefined => LOOPS.find((loop) => loop.company === company)
