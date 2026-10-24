// Phone keypad words three ways: scan the list once for one number, build an
// index from digit string to words so many numbers cost one lookup each, then
// keep that index current while words are added and removed.

const KEYPAD = {
  2: 'abc', 3: 'def', 4: 'ghi', 5: 'jkl',
  6: 'mno', 7: 'pqrs', 8: 'tuv', 9: 'wxyz',
}
const DIGIT_OF = {}
for (const [digit, letters] of Object.entries(KEYPAD)) {
  for (const letter of letters) DIGIT_OF[letter] = digit
}

// The number you would dial to type word on a phone keypad.
function digitsOf(word) {
  let out = ''
  for (const letter of word) out += DIGIT_OF[letter]
  return out
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} knownWords
 * @param {string} phoneNumber
 * @return {string[]}
 */
var wordsFor = function(knownWords, phoneNumber) {
  // Turn each word into digits, never the digits into letters. A word costs
  // its own length; the letters of an n digit number are up to 4^n strings.
  return knownWords.filter(
    (word) => word.length === phoneNumber.length && digitsOf(word) === phoneNumber,
  )
}

// ---- level 2 ----------------------------------------------------------
// Digit string -> the words that dial it, built once. Each bucket is a Set,
// which keeps the words in the order they were added and removes one in O(1).
/**
 * @param {string[]} knownWords
 */
var PhoneWords = function(knownWords) {
  this.byNumber = new Map()
  for (const word of knownWords) this.addWord(word)
}

/**
 * @param {string} phoneNumber
 * @return {string[]}
 */
PhoneWords.prototype.lookup = function(phoneNumber) {
  const bucket = this.byNumber.get(phoneNumber)
  return bucket ? [...bucket] : []
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} word
 * @return {boolean}
 */
PhoneWords.prototype.addWord = function(word) {
  const number = digitsOf(word)
  let bucket = this.byNumber.get(number)
  if (!bucket) {
    bucket = new Set()
    this.byNumber.set(number, bucket)
  }
  if (bucket.has(word)) return false
  bucket.add(word)
  return true
}

/**
 * @param {string} word
 * @return {boolean}
 */
PhoneWords.prototype.removeWord = function(word) {
  const number = digitsOf(word)
  const bucket = this.byNumber.get(number)
  if (!bucket || !bucket.delete(word)) return false
  if (bucket.size === 0) this.byNumber.delete(number)
  return true
}
