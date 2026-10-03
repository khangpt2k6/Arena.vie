const user = {
  name: 'Ada',
  regular() {
    return this === undefined ? 'no this' : this.name
  },
  arrow: () => typeof this,
  nested() {
    const inner = () => this.name
    return inner()
  },
}

console.log(user.regular())

const detached = user.regular
console.log(detached())

console.log(user.arrow())
console.log(user.nested())

const bound = user.regular.bind({ name: 'Lin' })
console.log(bound())
console.log(bound.call({ name: 'Grace' }))

const rebound = bound.bind({ name: 'Bob' })
console.log(rebound())
