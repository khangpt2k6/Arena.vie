/**
 * The free trial switch, server side. While true, any signed in account may
 * use the assistant, VIP or not. The app has its own copy (VIP_OPEN_TO_ALL in
 * src/lib/vipInfo.ts); flip both together and redeploy ai-assist.
 */
export const VIP_OPEN_TO_ALL = true
