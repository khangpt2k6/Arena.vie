/**
 * Who may use the interview rooms.
 *
 * This list is a courtesy, not a lock. It ships inside the bundle and anyone
 * can edit it in their own browser in ten seconds. The lock is the
 * private.allowed_emails table in Postgres, which decides what the database
 * will actually do; this only mirrors it so someone who is not on it gets one
 * clear sentence instead of a page that half loads and then fails.
 *
 * Keep the two in step. Adding someone here without adding them there gets
 * them a working looking screen that cannot save anything.
 */
export const ALLOWED_EMAILS: readonly string[] = ['2006tuankhang@gmail.com']

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false
  return ALLOWED_EMAILS.includes(email.trim().toLowerCase())
}
