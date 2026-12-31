import type { ProblemCard } from '../../problems/types'
import { usualProblems } from '../../lib/scope'
import type { ProblemProgress } from '../../lib/storage'

const pad = (value: number) => String(value).padStart(2, '0')

/** Local calendar day, yyyy-mm-dd. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Same pick for everyone on the same local day, and a new one tomorrow. Never one the list leaves out. */
export function dailyProblem(date = new Date()): ProblemCard {
  let hash = 2166136261
  for (const char of dayKey(date)) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return usualProblems[(hash >>> 0) % usualProblems.length]
}

/** Every local day with a submission or a solve on it. */
export function activeDays(progress: Record<string, ProblemProgress>): Set<string> {
  const days = new Set<string>()
  for (const entry of Object.values(progress)) {
    for (const record of entry.history ?? []) days.add(dayKey(new Date(record.at)))
    if (entry.solvedAt) days.add(dayKey(new Date(entry.solvedAt)))
  }
  return days
}

/** Consecutive active days ending today, or yesterday if today is still open. */
export function currentStreak(active: Set<string>, today = new Date()): number {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!active.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let count = 0
  while (active.has(dayKey(cursor))) {
    count += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}
