import { ImportError, type RawQuestion } from './leetcode.ts'

/**
 * LeetCode's public GraphQL, the same endpoint its own pages call. No login:
 * every field used here is readable anonymously for free problems.
 */

export type Fetcher = typeof fetch

const ENDPOINT = 'https://leetcode.com/graphql'
const HEADERS = {
  'Content-Type': 'application/json',
  Referer: 'https://leetcode.com/problemset/',
  'User-Agent': 'Mozilla/5.0 (compatible; ArenaVie/1.0)',
}

const LIST = `query list($skip: Int!, $limit: Int!, $filters: QuestionListFilterInput) {
  list: questionList(categorySlug: "", limit: $limit, skip: $skip, filters: $filters) {
    total: totalNum
    questions: data { questionFrontendId titleSlug isPaidOnly }
  }
}`

const QUESTION = `query question($slug: String!) {
  question(titleSlug: $slug) {
    questionFrontendId title titleSlug difficulty isPaidOnly
    content exampleTestcases metaData
    codeSnippets { langSlug code }
  }
}`

interface ListData {
  list: { total: number; questions: { questionFrontendId: string; titleSlug: string; isPaidOnly: boolean }[] }
}

async function gql<T>(query: string, variables: Record<string, unknown>, fetcher: Fetcher): Promise<T> {
  let response: Response
  try {
    response = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ImportError('LeetCode did not answer.')
  }
  if (response.status === 429) throw new ImportError('LeetCode is rate limiting. Try again in a minute.')
  if (!response.ok) throw new ImportError(`LeetCode refused the request (${response.status}).`)
  let body: { data?: T; errors?: { message: string }[] }
  try {
    body = (await response.json()) as typeof body
  } catch {
    // A bot challenge page comes back as 200 HTML. Say so, never dump it.
    throw new ImportError('LeetCode sent something that is not JSON, likely a bot check.')
  }
  if (!body.data) throw new ImportError(body.errors?.[0]?.message ?? 'LeetCode sent an empty answer.')
  return body.data
}

export async function slugForId(id: string, fetcher: Fetcher = fetch): Promise<string> {
  const data = await gql<ListData>(LIST, { skip: 0, limit: 50, filters: { searchKeywords: id } }, fetcher)
  const hit = data.list.questions.find((question) => question.questionFrontendId === id)
  if (!hit) throw new ImportError(`No LeetCode problem ${id}.`)
  return hit.titleSlug
}

export async function fetchQuestion(slug: string, fetcher: Fetcher = fetch): Promise<RawQuestion> {
  const data = await gql<{ question: RawQuestion | null }>(QUESTION, { slug }, fetcher)
  if (!data.question) throw new ImportError(`No LeetCode problem "${slug}".`)
  return data.question
}

/** A random free problem. Paid picks are skipped a few times before giving up. */
export async function randomFreeSlug(
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD',
  fetcher: Fetcher = fetch,
): Promise<string> {
  const filters = difficulty ? { difficulty } : {}
  const head = await gql<ListData>(LIST, { skip: 0, limit: 1, filters }, fetcher)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const skip = Math.floor(Math.random() * head.list.total)
    const page = await gql<ListData>(LIST, { skip, limit: 1, filters }, fetcher)
    const pick = page.list.questions[0]
    if (pick && !pick.isPaidOnly) return pick.titleSlug
  }
  throw new ImportError('Could not land on a free problem. Spin again.')
}
