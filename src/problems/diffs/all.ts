import { edges } from './edges'
import { opening } from './opening'
import { records } from './records'
import { service } from './service'
import { state } from './state'
import type { DiffPuzzle } from './types'

export const ALL_DIFFS: DiffPuzzle[] = [...opening, ...edges, ...records, ...state, ...service]
