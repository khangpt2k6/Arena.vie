function Animal(name) {
  this.name = name
}
Animal.prototype.sound = 'generic'
Animal.prototype.speak = function () {
  return `${this.name} makes a ${this.sound} sound`
}

const cat = new Animal('Cat')
const dog = new Animal('Dog')
dog.sound = 'woof'

console.log(cat.speak())
console.log(dog.speak())

Animal.prototype.sound = 'loud'
console.log(cat.speak())
console.log(dog.speak())

delete dog.sound
console.log(dog.speak())
console.log(cat.hasOwnProperty('sound'), 'sound' in cat)

Animal.prototype = {
  speak() {
    return 'replaced'
  },
}
console.log(cat.speak())
console.log(new Animal('Cow').speak())
