function greet(name = 'stranger', greeting = `Hello, ${name}`) {
  return greeting
}

console.log(greet())
console.log(greet('Ada'))
console.log(greet(undefined, 'Hi'))
console.log(greet(null))
console.log(greet(0))

let calls = 0
function stamp(id = ++calls) {
  return id
}
console.log(stamp(), stamp(10), stamp())
console.log(greet.length, stamp.length)

function settings({ theme = 'light', size = 12 } = {}) {
  return `${theme} ${size}`
}
console.log(settings())
console.log(settings({ size: 0 }))
