import { delivery } from './delivery'
import { edges } from './edges'
import { ledgers } from './ledgers'
import { opening } from './opening'
import { people } from './people'
import { proofs } from './proofs'
import { records } from './records'
import { service } from './service'
import { state } from './state'
import type { DiffPuzzle } from './types'

export const ALL_DIFFS: DiffPuzzle[] = [
  ...opening, ...edges, ...records, ...state, ...service,
  ...proofs, ...delivery, ...people, ...ledgers,
]
