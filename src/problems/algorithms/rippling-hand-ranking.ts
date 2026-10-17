import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-hand-ranking.leetcode.json'
import referenceJavaScript from './rippling-hand-ranking.reference.js?raw'
import referencePython from './rippling-hand-ranking.reference.py?raw'
import starterJavaScript from './rippling-hand-ranking.starter.js?raw'
import starterPython from './rippling-hand-ranking.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Camel Cards is a simplified poker for two players. Each card is a digit
from <code>1</code> to <code>9</code>, where <code>9</code> is the highest and
<code>1</code> the lowest. There are no suits and no letter cards, and a label
may appear any number of times. A hand is five cards, written as a string in
the order they were dealt, so <code>"33322"</code> was dealt 3, 3, 3, 2, 2.</p>
<p>Every hand has exactly one type. From strongest to weakest:</p>
<table>
  <tr><th>Type</th><th>Meaning</th><th>Example</th></tr>
  <tr><td>Five of a kind</td><td>All five cards the same</td><td><code>99999</code></td></tr>
  <tr><td>Four of a kind</td><td>Four the same, one different</td><td><code>99998</code></td></tr>
  <tr><td>Full house</td><td>Three the same, plus two of another label</td><td><code>33322</code></td></tr>
  <tr><td>Two pair</td><td>Two the same, two of another label, one different</td><td><code>33224</code></td></tr>
  <tr><td>Three of a kind</td><td>Three the same, the other two different from it and from each other</td><td><code>99987</code></td></tr>
  <tr><td>One pair</td><td>Two the same, the other three all different</td><td><code>55432</code></td></tr>
  <tr><td>High card</td><td>All five different</td><td><code>97531</code></td></tr>
</table>
<p>The order is this game's, not poker's: two pair ranks
<strong>above</strong> three of a kind. Straights and flushes do not exist, so
<code>12345</code> is high card.</p>
<p>One hand is <strong>stronger</strong> than another when:</p>
<ul>
  <li>its type is stronger, whatever the cards; or</li>
  <li>both have the same type, and comparing the cards position by position
  <strong>from the last card dealt to the first</strong>, the first position
  where they differ holds the higher card. Do not sort the hands.</li>
</ul>
<p>Two hands with the same cards in the same order are equal. Any two
different hands are never equal, since some position tells them apart.</p>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>About nine reports from October 2025 to October 2026, all for Software
Engineer roles, in phone screens and in the onsite rounds where AI tools are
allowed. None says intern. The rules differ between reports, so this version
picks one consistent set and says where it chose.</p>
<ul>
  <li><strong>January 2026, phone screen, prompt quoted</strong> (PracHub):
  "Let's build a card game called Camel Cards", with four card hands labeled
  9 down to 1, the types four of a kind, two pair, three of a kind, one pair
  and high card in that order, the tie-break "card-by-card from most recently
  dealt to first dealt [right to left]. You should not sort the cards", and
  <code>evaluate(hand1, hand2)</code> returning <code>"HAND_1"</code>,
  <code>"HAND_2"</code> or <code>"TIE"</code>. It adds: "In the future, we
  will introduce many more hand types, so design your solution to make it easy
  to add more hand types. We want to see good OOP practices." The candidate
  had about 40 minutes to code.</li>
  <li><strong>January 2026, phone screen</strong> (PracHub, from a 1point3acres post): the five
  card version used here, with five of a kind, four of a kind, full house, two
  pair, three of a kind, one pair and high card, the same right to left rule
  with no sorting, and a second task: <code>best_hand(partial_hand)</code> and
  <code>worst_hand(partial_hand)</code>, with <code>"99"</code> giving
  <code>"99999"</code> and <code>"99321"</code>, and a complete hand returned
  as it is. That worst hand only comes out with the right to left rule; read
  left to right it would be <code>"99123"</code>. An AI chat was available in
  the code pad.</li>
  <li><strong>March 2026, onsite AI coding round</strong> (1point3acres): two
  hands compared under a list of rules, solved with a strategy per rule
  instead of a chain of conditions. The follow-up said some cards may not
  arrive because of the network, and asked whether the result is a win, a
  loss, a tie or unknown. The candidate's AI suggested working out each
  player's strongest and weakest possible hand; the interviewer asked them to
  explain it and time ran out. That is level 3.</li>
  <li><strong>October 2025, phone screen</strong>: compare two hands, same
  type compared by card values (three of a kind 8883 beats 7773), then
  <code>add_type(type_id, matches_function)</code> and an
  <code>evaluate</code> that takes the order of the types as an argument. The
  editorial covers it as a follow-up.</li>
  <li>An April 2026 onsite AI coding round and a March 2026 San Francisco
  offer post on
  <a href="https://leetcode.com/discuss/post/7649290/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
  both name the card game as one of the questions asked. PracHub also lists
  it for technical screens in May, September and October 2026.</li>
</ul>
<p>Where the reports disagree: one uses four cards; PracHub's own write-ups
put three of a kind above two pair, as poker does, and one compares left to
right, but those rules are the site's guesses and say so. This version keeps
the order and the direction of the two quoted prompts. The return strings
come from the January prompt. Known cards sitting at the front of a partial
hand matches the <code>"99"</code> example. In level 3 the missing cards are
filled independently, with no shared deck, which is a choice made here: the
March report does not give its card rules.</p>
`

export const ripplingHandRanking: Problem = {
  slug: 'rippling-hand-ranking',
  title: 'Rank Card Hands, Then Fill the Gaps',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Hashing', 'Enumeration', 'Open closed principle'],
  oopFocus: [
    'Keep the hand types in one list, strongest first, so a new type is one new line',
    'Turn a hand into one comparable value and compare those, never branch on two types',
    'Reuse the level 1 ordering unchanged for the best, the worst and the sure outcome',
  ],
  summary:
    "Rippling's Camel Cards: compare two five card hands by type then right to left, find the strongest and weakest fill of a partial hand, then decide whether two partial hands already have a sure winner.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Compare two hands',
      goal: 'Classify each hand once and compare by type, then right to left',
      description: 'The phone screen question, with more hand types promised later.',
      statement: `
<p>Given two complete hands <code>hand1</code> and <code>hand2</code>, return
<code>"HAND_1"</code> if <code>hand1</code> is stronger,
<code>"HAND_2"</code> if <code>hand2</code> is stronger, or
<code>"TIE"</code> if they are equal.</p>
<p>The interviewer adds that many more hand types will be introduced later.
Adding one, or moving one up or down the order, should change a single place
in your code, not the comparison.</p>
<p>Write <code>compareHands(hand1, hand2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>hand1.length == hand2.length == 5</code></li>
  <li>Every character is a digit from <code>1</code> to <code>9</code>.</li>
</ul>
<p><strong>Follow-up:</strong> how many lines change when the interviewer adds
a new type between full house and two pair?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Best and worst completion',
      goal: 'Search every filling with the level 1 ordering',
      description: 'The second task of the phone screen: some cards are not dealt yet.',
      statement: `
<p>Some cards have not been dealt yet. <code>partial</code> holds the cards
dealt so far, between 0 and 5 of them, in the order they were dealt. The
missing cards fill the remaining positions at the end, and each one can be any
digit from <code>1</code> to <code>9</code>, independently of the others.</p>
<p>Return a list of two complete hands: the strongest hand
<code>partial</code> can become, then the weakest. Both start with
<code>partial</code>. A complete <code>partial</code> is returned as both.</p>
<p>Since no two different hands are equal, the strongest and the weakest
completions are each unique.</p>
<p>Write <code>bestAndWorst(partial)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= partial.length &lt;= 5</code></li>
  <li>Every character is a digit from <code>1</code> to <code>9</code>.</li>
</ul>
<p><strong>Follow-up:</strong> the interviewer accepts trying every filling.
How many are there at most, and what does the whole search cost?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Partial against partial',
      goal: 'Decide a sure outcome from each hand\'s extremes',
      description: 'The onsite follow-up: cards lost on the network.',
      statement: `
<p>Now cards can go missing on the network, so either hand, or both, may be
partial. As in level 2, a partial hand holds the cards that arrived, in
order, and each missing card at the end can be any digit from
<code>1</code> to <code>9</code>. The two hands are filled independently.</p>
<p>Return:</p>
<ul>
  <li><code>"HAND_1"</code> if <code>hand1</code> is stronger for every way to fill both hands,</li>
  <li><code>"HAND_2"</code> if <code>hand2</code> is stronger for every way,</li>
  <li><code>"TIE"</code> if they are equal for every way,</li>
  <li><code>"UNKNOWN"</code> otherwise.</li>
</ul>
<p>With two complete hands the answer is the level 1 answer.</p>
<p>Write <code>comparePartial(hand1, hand2)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= hand1.length, hand2.length &lt;= 5</code></li>
  <li>Every character is a digit from <code>1</code> to <code>9</code>.</li>
</ul>
<p><strong>Follow-up:</strong> trying every pair of fillings is up to
59,049 squared comparisons when both hands are empty. Can you decide it from
a handful of hands per side?</p>
`,
    },
  ],
  hints: [
    'A hand\'s type depends only on how many cards share each label. Count them and sort the counts largest first: 33224 gives [2, 2, 1] and 33322 gives [3, 2].',
    'Keep the types in one list, strongest first, each holding the pattern it matches. Classifying a hand is finding the first type in the list that matches.',
    'Give each hand one comparable value: its type\'s strength, then its cards reversed. Comparing two hands is then comparing two values, with no branch per pair of types.',
    'Level 2: there are at most 9^5 = 59,049 fillings. Try them all and keep the largest and the smallest value from level 1.',
    'Level 3: the two hands are filled independently. Hand 1 wins every time exactly when its weakest filling beats hand 2\'s strongest one.',
    'A partial hand has at least nine fillings and no two of them are equal, so a sure tie needs two complete, identical hands.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is the type order?</strong> Not poker's. Here two pair beats three of a kind. Read it back to the interviewer.</li>
  <li><strong>Which way does the tie-break run?</strong> From the last card dealt to the first, and the hands are not sorted. Both reported prompts say so, and the <code>"99321"</code> example only works that way.</li>
  <li><strong>How many copies of a label can a hand hold?</strong> Any number, so five of a kind exists.</li>
  <li><strong>What comes back?</strong> <code>"HAND_1"</code>, <code>"HAND_2"</code> or <code>"TIE"</code>, not a number.</li>
  <li><strong>Where do the missing cards go?</strong> At the end, after the known ones. Ask, since it changes level 2.</li>
</ul>

<h3>Level 1: a list of types and one comparable value</h3>
<p>The type depends only on the sizes of the groups of equal cards, so count
once and sort the sizes. Each type is an object that knows the pattern it
matches, and the list holds them strongest first:</p>
<pre><code>def group_sizes(hand):
    return tuple(sorted(Counter(hand).values(), reverse=True))

class HandType:
    def __init__(self, name, groups):
        self.name = name
        self.groups = groups

    def matches(self, groups):
        return groups == self.groups

HAND_TYPES = [  # strongest first
    HandType("five of a kind", (5,)),
    HandType("four of a kind", (4, 1)),
    HandType("full house", (3, 2)),
    HandType("two pair", (2, 2, 1)),
    HandType("three of a kind", (3, 1, 1)),
    HandType("one pair", (2, 1, 1, 1)),
    HandType("high card", (1, 1, 1, 1, 1)),
]

def strength(hand):
    groups = group_sizes(hand)
    for rank, hand_type in enumerate(HAND_TYPES):
        if hand_type.matches(groups):
            return (len(HAND_TYPES) - rank, hand[::-1])

def compareHands(self, hand1, hand2):
    a, b = strength(hand1), strength(hand2)
    if a &gt; b:
        return "HAND_1"
    return "HAND_2" if b &gt; a else "TIE"</code></pre>
<ul>
  <li>The value is the type's strength, then the hand reversed. Tuples compare element by element, so the type decides first and the reversed cards give the right to left rule for free. Single digits compare as characters the same way they compare as numbers.</li>
  <li>This is the design the "many more hand types" line is testing. A new type is one line in the list, and moving a type is moving a line. Nothing else knows the order. A chain of <code>if</code> on <code>max(counts)</code>, or a branch per pair of types, is what the interviewers mark down.</li>
  <li>A type that is not a group pattern, a straight say, subclasses <code>HandType</code> and overrides <code>matches</code> to look at the cards.</li>
  <li>In JavaScript, build the same list of objects and a <code>compareStrength(a, b)</code> that compares the type index first and the reversed strings second.</li>
</ul>

<h3>Level 2: try every filling</h3>
<p>Both reports of this part say the interviewer accepted a brute force, and
it is the right first answer because it reuses level 1 untouched. With
<code>m</code> missing cards there are <code>9^m</code> fillings, at most
59,049, and each costs a constant to classify.</p>
<pre><code>def extremes(partial):
    hands = [partial + "".join(tail)
             for tail in product("123456789", repeat=5 - len(partial))]
    return max(hands, key=strength), min(hands, key=strength)</code></pre>
<p>Why the answer is unique: two different hands differ in some position. If
their types differ the type decides, and if not, the right to left scan
reaches that position. So the ordering is total and strict, and no
tie-breaking rule between equally good completions is needed.</p>
<p>A direct construction exists, but it depends on the type order, which is
exactly what the interviewer says will change. With <code>"123"</code> known,
piling the missing cards onto one label gives three of a kind,
<code>"12333"</code>, yet the best here is two pair, <code>"12323"</code>.
Under poker's order the answer would flip. The worst is easier: add new
labels, lowest last, so <code>"99"</code> becomes <code>"99321"</code> and
<code>"1"</code> becomes <code>"15432"</code>. Mention both, code the
search.</p>

<h3>Level 3: compare the extremes</h3>
<p>The two hands are filled independently, so hand 1 is stronger for every
pair of fillings exactly when its weakest filling beats hand 2's strongest
one. The mirror test gives <code>"HAND_2"</code>.</p>
<pre><code>def comparePartial(self, hand1, hand2):
    best1, worst1 = extremes(hand1)
    best2, worst2 = extremes(hand2)
    if strength(worst1) &gt; strength(best2):
        return "HAND_1"
    if strength(worst2) &gt; strength(best1):
        return "HAND_2"
    return "TIE" if best1 == worst1 == best2 == worst2 else "UNKNOWN"</code></pre>
<p>A sure tie needs every filling of one hand to equal every filling of the
other. A partial hand has at least nine fillings that are all different, so
that only happens when both hands are complete and identical. This is the
idea the March 2026 candidate's AI produced and the candidate could not
explain: be ready to say it in two sentences.</p>

<h3>Complexity</h3>
<ul>
  <li><code>compareHands</code>: O(T) for T hand types, since a five card hand costs a constant to count.</li>
  <li><code>bestAndWorst</code>: O(9^m x T) for m missing cards, at most 59,049 hands.</li>
  <li><code>comparePartial</code>: two level 2 searches and three comparisons, instead of 9^(m1 + m2) pairs.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Using poker's order and ranking three of a kind above two pair.</li>
  <li>Sorting the hand before the tie-break, or comparing left to right. <code>"29999"</code> beats <code>"33332"</code> here because the last cards are 9 and 2.</li>
  <li>Classifying by the largest group alone, which calls a full house three of a kind and two pair one pair.</li>
  <li>Comparing <code>int(hand)</code> or the hand string directly. Both read left to right.</li>
  <li>Picking the best completion by type alone and filling the rest with nines, which gives <code>"12999"</code> (three of a kind) for <code>"12"</code> when <code>"12222"</code> is four of a kind.</li>
  <li>In level 3, answering <code>"TIE"</code> for <code>"99999"</code> against <code>"9999"</code>. Only one filling ties; the other eight lose to five nines.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A custom order.</strong> The October 2025 report asked for <code>add_type(type_id, matches_function)</code> and an <code>evaluate</code> that takes the order as a list of type ids. With a registry that is a dictionary from id to matcher and a lookup of the rank from the given list.</li>
  <li><strong>A joker.</strong> It counts as any label for the type and as the lowest card in the tie-break. Try every label for each joker when classifying, the same search as level 2. Adding them to the largest group is not enough here: <code>"12JJ3"</code> would become three of a kind, while two pair ranks higher.</li>
  <li><strong>A real deck.</strong> With four copies of each label, level 2 must skip fillings that use a fifth copy, and in level 3 the hands are no longer independent, so the extremes test is only a sufficient check.</li>
  <li><strong>Letter cards.</strong> Map <code>T J Q K A</code> to ranks once and compare those instead of characters.</li>
  <li><strong>Sort 1,000 hands.</strong> Sort by <code>strength</code> as the key: O(n log n) comparisons of constant cost.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-hand-ranking.tests.json').then((module) => module.default as TestCase[]),
}
