import type { Entrant, Solve } from './leaderboard'
import type { AvatarBackground, AvatarFace } from './profile'
import type { Difficulty, Problem } from '../problems/types'

/*
 * The seed roster: invented solvers that fill the leaderboard while the site
 * is young. None of them is an account and none of the names belongs to
 * anyone in particular.
 *
 * Only the shape of each one is written down (how many they have solved, how
 * long their streak is, how busy their week was). The solves themselves are
 * drawn from the real problem list with a seeded generator, dated relative to
 * today, so the board always looks current and every number on it comes out
 * of the same scoring code a real account goes through.
 *
 * To run the board on real accounts only, empty SEEDS.
 */

interface Seed {
  name: string
  face: AvatarFace
  background: AvatarBackground
  /** Problems solved in total. */
  solved: number
  /** Days in a row, ending today or (when `rested`) yesterday. */
  streak: number
  /** Extra solves inside the last week, on top of the streak days. */
  week: number
  rested?: boolean
}

const portrait = (id: Extract<AvatarFace, { kind: 'portrait' }>['id']): AvatarFace => ({ kind: 'portrait', id })
const pal = (id: Extract<AvatarFace, { kind: 'pal' }>['id']): AvatarFace => ({ kind: 'pal', id })
const owl = (mood: Extract<AvatarFace, { kind: 'owl' }>['mood']): AvatarFace => ({ kind: 'owl', mood })

const SEEDS: Seed[] = [
  { name: 'Minh Anh Tran', face: portrait('fox'), background: 'amber', solved: 118, streak: 41, week: 6 },
  { name: 'Priya Raman', face: portrait('cat-girl'), background: 'violet', solved: 109, streak: 23, week: 9 },
  { name: 'Ethan Park', face: portrait('headphones'), background: 'night', solved: 101, streak: 12, week: 3, rested: true },
  { name: 'Sofia Alvarez', face: portrait('unicorn'), background: 'rose', solved: 92, streak: 17, week: 7 },
  { name: 'Quoc Bao Nguyen', face: portrait('ninja'), background: 'night', solved: 86, streak: 9, week: 5 },
  { name: 'Hannah Becker', face: pal('bunny-laptop'), background: 'easy', solved: 79, streak: 30, week: 2 },
  { name: 'Arjun Mehta', face: portrait('tiger'), background: 'amber', solved: 73, streak: 6, week: 8 },
  { name: 'Yuki Tanaka', face: portrait('axolotl'), background: 'rose', solved: 68, streak: 0, week: 1 },
  { name: 'Linh Pham', face: pal('cat-music'), background: 'violet', solved: 61, streak: 14, week: 4 },
  { name: 'Mateo Rossi', face: portrait('knight'), background: 'brand', solved: 57, streak: 3, week: 6, rested: true },
  { name: 'Amara Okafor', face: portrait('lion'), background: 'amber', solved: 52, streak: 8, week: 3 },
  { name: 'Duc Huy Le', face: pal('raccoon-cool'), background: 'night', solved: 47, streak: 5, week: 5 },
  { name: 'Chloe Martin', face: portrait('otter'), background: 'easy', solved: 43, streak: 0, week: 0 },
  { name: 'Omar Haddad', face: owl('cool'), background: 'brand', solved: 39, streak: 11, week: 2 },
  { name: 'Mei Lin Zhou', face: portrait('bunny'), background: 'rose', solved: 35, streak: 4, week: 4 },
  { name: 'Lucas Ferreira', face: pal('fox-laptop'), background: 'amber', solved: 31, streak: 2, week: 3 },
  { name: 'Thao Vy Hoang', face: portrait('deer'), background: 'easy', solved: 27, streak: 7, week: 1 },
  { name: 'Daniel Kim', face: portrait('robot'), background: 'night', solved: 24, streak: 0, week: 2 },
  { name: 'Aisha Rahman', face: pal('panda-graduate'), background: 'violet', solved: 20, streak: 3, week: 2, rested: true },
  { name: 'Noah Fischer', face: owl('laptop'), background: 'brand', solved: 17, streak: 1, week: 1 },
  { name: 'Ngoc Han Vu', face: portrait('koala'), background: 'easy', solved: 14, streak: 5, week: 0 },
  { name: 'Isabella Costa', face: pal('fairy'), background: 'rose', solved: 11, streak: 0, week: 1 },
  { name: 'Tuan Kiet Bui', face: portrait('shiba'), background: 'amber', solved: 8, streak: 2, week: 0 },
  { name: 'Elena Petrova', face: owl('graduate'), background: 'violet', solved: 5, streak: 1, week: 0 },
]

const DAY_MS = 86_400_000
const WEIGHT: Record<Difficulty, number> = { Easy: 0, Medium: 0.7, Hard: 1.5, Advanced: 2.4 }

/** mulberry32: small, fast, and the same sequence in every browser. */
function generator(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text: string): number {
  let value = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619)
  }
  return value >>> 0
}

/**
 * The roster as entrants, solved against `pool`. `now` anchors the dates, and
 * the same `now` day always yields the same board.
 */
export function seedRoster(pool: readonly Pick<Problem, 'slug' | 'difficulty'>[], now: number): Entrant[] {
  const today = new Date(now)
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()

  return SEEDS.map((seed) => {
    const random = generator(hash(seed.name))

    // Easy ones first with some noise, the way people actually work a list.
    const order = pool
      .map((problem) => ({ slug: problem.slug, key: WEIGHT[problem.difficulty] + random() * 2.2 }))
      .sort((a, b) => a.key - b.key)
      .slice(0, Math.min(seed.solved, pool.length))
      .map((item) => item.slug)

    // Which day each solve landed on, newest first.
    const first = seed.rested ? 1 : 0
    const days: number[] = []
    for (let day = 0; day < seed.streak; day += 1) days.push(first + day)
    for (let extra = 0; extra < seed.week; extra += 1) {
      days.push(seed.streak > 0 ? first + Math.floor(random() * Math.min(seed.streak, 7)) : 2 + Math.floor(random() * 5))
    }
    // The rest sit behind a gap day, so they never lengthen the streak.
    const floor = first + seed.streak + 1 + (seed.streak > 0 ? 0 : 7)
    while (days.length < order.length) days.push(floor + 1 + Math.floor(random() * 80))
    days.length = order.length
    days.sort((a, b) => a - b)

    // The hardest of what they solved came last, so it lands on the newest days.
    const solves: Solve[] = order
      .reverse()
      .map((slug, index) => {
        const at = midnight - days[index] * DAY_MS + Math.floor((8 + random() * 15) * 3_600_000)
        return [slug, Math.min(at, now - 5 * 60_000)] as const
      })

    return {
      id: `seed-${hash(seed.name).toString(16)}`,
      name: seed.name,
      face: seed.face,
      background: seed.background,
      solves,
      seed: true,
    }
  })
}
