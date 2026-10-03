const obj = {}
obj.b = 1
obj[2] = 'two'
obj.a = 2
obj[1] = 'one'
obj['-1'] = 'minus'
obj['01'] = 'leading zero'
obj[Symbol('s')] = 'symbol'

console.log(Object.keys(obj).join(' '))
console.log(JSON.stringify(obj))

const map = new Map([
  ['b', 1],
  [2, 'two'],
  ['a', 2],
  [1, 'one'],
])
console.log([...map.keys()].join(' '))

delete obj.b
obj.b = 3
console.log(Object.keys(obj).join(' '))
