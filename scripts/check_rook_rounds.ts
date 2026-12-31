/** The rounds Rook has a script for, loaded one at a time so a check does not read every problem. */
import type { Problem } from '../src/problems/types'

export const PROBLEMS: Record<string, () => Promise<Problem>> = {
  'ai-ride-fares': async () => (await import('../src/problems/codebase/ai-ride-fares/meta')).aiRideFares,
  'ai-warehouse-reservations': async () => (await import('../src/problems/codebase/ai-warehouse-reservations/meta')).aiWarehouseReservations,
  'ai-rippling-expense-policy': async () => (await import('../src/problems/codebase/ai-rippling-expense-policy/meta')).aiRipplingExpensePolicy,
  'ai-microsoft-blob-service': async () => (await import('../src/problems/codebase/ai-microsoft-blob-service/meta')).aiMicrosoftBlobService,
  'ai-servicenow-case-portal': async () => (await import('../src/problems/codebase/ai-servicenow-case-portal/meta')).aiServicenowCasePortal,
}
