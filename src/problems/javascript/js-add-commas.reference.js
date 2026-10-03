// A method on String.prototype is visible to every string in the program, so
// it is added the way the built-in methods are: writable and configurable, so
// it can still be replaced or removed, and not enumerable, so for..in over a
// string never trips over it.
Object.defineProperty(String.prototype, 'addCommas', {
  // Array.from walks the string by code point, the same as for..of, so an
  // emoji made of a surrogate pair stays whole. split('') would cut it in two.
  // A default parameter only replaces undefined, so '' and 0 still count as
  // separators, and join turns any other value into a string.
  value: function addCommas(separator = ',') {
    return Array.from(this).join(separator)
  },
  writable: true,
  enumerable: false,
  configurable: true,
})

/** Groups the integer digits of n in threes, leaving every other digit alone. */
function formatThousands(n) {
  // NaN and the infinities have no digits to group.
  if (!Number.isFinite(n)) return String(n)
  // String(n) gives the shortest digits that round trip, and String(-0) is
  // '0'. Doing the split with arithmetic (n % 1) would bring float error into
  // the fraction, 1234567.891 % 1 is 0.8910000000000764.
  const text = String(n)
  const sign = text.startsWith('-') ? '-' : ''
  const [whole, fraction] = text.slice(sign.length).split('.')
  const groups = []
  for (let end = whole.length; end > 0; end -= 3) {
    groups.unshift(whole.slice(Math.max(0, end - 3), end))
  }
  return sign + groups.join(',') + (fraction === undefined ? '' : '.' + fraction)
}
