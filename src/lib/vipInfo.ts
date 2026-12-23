/**
 * The VIP facts copy needs, apart from plan.ts so the landing page can quote
 * them without starting the auth listeners that come with the plan store.
 */

export const VIP_PRICE = '$14.99'

/**
 * The free trial switch. While true, every visitor (signed out included) is
 * treated as VIP: no locks, no walls, no "Go VIP". Set it back to false to
 * put the paywall back. The AI assistant is checked on the server too, so
 * flip VIP_OPEN_TO_ALL in supabase/functions/_shared/access.ts with it and
 * redeploy ai-assist.
 */
export const VIP_OPEN_TO_ALL = true

/** Who to ask for access instead of paying. */
export const ADMIN_CONTACT = { name: 'Kevin Phan', email: '2006tuankhang@gmail.com' }
