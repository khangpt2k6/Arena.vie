// Every hand type is one HandType in HAND_TYPES, listed strongest first, so a
// new type is one new line and no comparison code changes. A hand's strength
// is its type, then its cards read from the last dealt to the first.
// Comparing two hands, or picking the best of many, goes through one compare
// function, and levels 2 and 3 never look at a hand type themselves.

const CARDS = '123456789'

// How many cards share each label, largest group first: 33224 is "2,2,1".
const groupSizes = (hand) => {
  const counts = new Map()
  for (const card of hand) counts.set(card, (counts.get(card) || 0) + 1)
  return [...counts.values()].sort((a, b) => b - a).join(',')
}

class HandType {
  constructor(name, groups) {
    this.name = name
    this.groups = groups.join(',')
  }

  matches(groups) {
    return groups === this.groups
  }
}

const HAND_TYPES = [ // strongest first
  new HandType('five of a kind', [5]),
  new HandType('four of a kind', [4, 1]),
  new HandType('full house', [3, 2]),
  new HandType('two pair', [2, 2, 1]),
  new HandType('three of a kind', [3, 1, 1]),
  new HandType('one pair', [2, 1, 1, 1]),
  new HandType('high card', [1, 1, 1, 1, 1]),
]

const strengthCache = new Map()

// Bigger is stronger. Digits compare as characters, so no Number() is needed.
const strength = (hand) => {
  if (!strengthCache.has(hand)) {
    const groups = groupSizes(hand)
    const rank = HAND_TYPES.findIndex((handType) => handType.matches(groups))
    if (rank < 0) throw new Error('no hand type matches ' + hand)
    strengthCache.set(hand, { type: HAND_TYPES.length - rank, cards: [...hand].reverse().join('') })
  }
  return strengthCache.get(hand)
}

// Positive when a is stronger, negative when b is, 0 for a tie.
const compareStrength = (a, b) => {
  const x = strength(a)
  const y = strength(b)
  if (x.type !== y.type) return x.type - y.type
  return x.cards < y.cards ? -1 : x.cards > y.cards ? 1 : 0
}

const verdict = (order) => (order > 0 ? 'HAND_1' : order < 0 ? 'HAND_2' : 'TIE')

// The strongest and the weakest of every way to fill the missing cards.
const extremes = (partial) => {
  let hands = [partial]
  while (hands[0].length < 5) {
    hands = hands.flatMap((hand) => [...CARDS].map((card) => hand + card))
  }
  let best = hands[0]
  let worst = hands[0]
  for (const hand of hands) {
    if (compareStrength(hand, best) > 0) best = hand
    if (compareStrength(hand, worst) < 0) worst = hand
  }
  return [best, worst]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} hand1
 * @param {string} hand2
 * @return {string}
 */
var compareHands = function(hand1, hand2) {
  return verdict(compareStrength(hand1, hand2))
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} partial
 * @return {string[]}
 */
var bestAndWorst = function(partial) {
  return extremes(partial)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} hand1
 * @param {string} hand2
 * @return {string}
 */
var comparePartial = function(hand1, hand2) {
  const [best1, worst1] = extremes(hand1)
  const [best2, worst2] = extremes(hand2)
  // Hand 1 always wins only if its weakest filling beats hand 2's strongest.
  if (compareStrength(worst1, best2) > 0) return 'HAND_1'
  if (compareStrength(worst2, best1) > 0) return 'HAND_2'
  // A partial hand has at least nine fillings, and no two tie, so a sure
  // tie needs two complete, identical hands.
  const sure = best1 === worst1 && best2 === worst2 && best1 === best2
  return sure ? 'TIE' : 'UNKNOWN'
}
