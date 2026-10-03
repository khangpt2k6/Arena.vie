console.log('A')

setTimeout(() => {
  console.log('B')
  Promise.resolve().then(() => console.log('C'))
}, 0)

setTimeout(() => console.log('D'), 0)

Promise.resolve()
  .then(() => {
    console.log('E')
    setTimeout(() => console.log('F'), 0)
  })
  .then(() => console.log('G'))

queueMicrotask(() => console.log('H'))

console.log('I')
