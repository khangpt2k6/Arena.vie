/**
 * The driver some authored problems are graded through.
 *
 * Rooms opened by the old LeetCode import stored a Python driver in
 * `room_problems.harness`, because their candidates write `class Solution`
 * rather than a program that reads stdin. Nothing writes that column any
 * more, but those rows still exist, so grading keeps honouring it. Kept apart
 * from the Supabase and runtime imports so a tsx script can test it.
 */

/** The line in a stored harness that the candidate's file replaces. */
export const SOLUTION_MARK = '# @@SOLUTION@@'

/**
 * The program that actually runs. No harness (a problem typed by hand) means
 * the file runs as written. A function replacer, so a `$&` in the candidate's
 * code stays literal.
 */
export function applyHarness(harness: string | null | undefined, source: string): string {
  return harness?.includes(SOLUTION_MARK) ? harness.replace(SOLUTION_MARK, () => source) : source
}
