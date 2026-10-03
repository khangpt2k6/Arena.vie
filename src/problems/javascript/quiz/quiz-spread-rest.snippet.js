const original = { name: 'Ada', tags: ['math'], address: { city: 'London' } }
const copy = { ...original }

copy.name = 'Lin'
copy.tags.push('code')
copy.address = { city: 'Paris' }

console.log(original.name)
console.log(original.tags.join(','))
console.log(original.address.city)

const list = [1, [2, 3]]
const listCopy = [...list]
listCopy[0] = 100
listCopy[1].push(4)
console.log(JSON.stringify(list))

function collect(first, ...rest) {
  return rest.length
}
console.log(collect(1, 2, 3))
console.log(collect(...'abc'))

const merged = { a: 1, b: 2, ...{ b: 3, c: 4 }, c: 5 }
console.log(JSON.stringify(merged))
