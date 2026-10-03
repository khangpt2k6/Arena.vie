function Plain() {
  this.kind = 'plain'
}

function ReturnsObject() {
  this.kind = 'lost'
  return { kind: 'returned object' }
}

function ReturnsPrimitive() {
  this.kind = 'kept'
  return 42
}

class Counted {
  static made = 0
  constructor() {
    Counted.made++
  }
}

console.log(new Plain().kind)
console.log(new ReturnsObject().kind)
console.log(new ReturnsPrimitive().kind)
console.log(new ReturnsObject() instanceof ReturnsObject)
console.log(new ReturnsPrimitive() instanceof ReturnsPrimitive)

new Counted()
new Counted()
console.log(Counted.made)

try {
  Counted()
} catch (error) {
  console.log(error.name)
}

try {
  Plain()
} catch (error) {
  console.log(error.name)
}
