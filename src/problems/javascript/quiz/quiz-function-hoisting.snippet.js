console.log(typeof greet)
console.log(typeof shout)
console.log(greet())

function greet() {
  return 'first'
}

var shout = function () {
  return 'HEY'
}

function greet() {
  return 'second'
}

try {
  wave()
} catch (error) {
  console.log(error.name)
}

var wave = () => 'hi'
console.log(wave())
