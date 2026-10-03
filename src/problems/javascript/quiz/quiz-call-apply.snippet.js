function describe(greeting, punctuation) {
  return `${greeting}, ${this.name}${punctuation}`
}

const ada = { name: 'Ada' }

console.log(describe.call(ada, 'Hi', '!'))
console.log(describe.apply(ada, ['Hello', '?']))
console.log(describe.call(ada, ['Hey', '.']))

const numbers = [5, 1, 9]
console.log(Math.max.apply(null, numbers))
console.log(Math.max(numbers))
console.log(Math.max(...numbers))
console.log(Math.max())
