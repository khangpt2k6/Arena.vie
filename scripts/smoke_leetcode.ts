/**
 * Hits real LeetCode. Not part of verify, because it needs the network.
 *
 *   npx tsx scripts/smoke_leetcode.ts
 */
import { parseQuestion } from '../supabase/functions/_shared/leetcode.ts'
import { fetchQuestion, randomFreeSlug, slugForId } from '../supabase/functions/_shared/leetcodeApi.ts'

const slug = await slugForId('1072')
const parsed = parseQuestion(await fetchQuestion(slug))
console.log(slug, parsed.signature.name, parsed.examples.map((example) => example.expected))
const random = await randomFreeSlug('EASY')
console.log('random easy:', random)
