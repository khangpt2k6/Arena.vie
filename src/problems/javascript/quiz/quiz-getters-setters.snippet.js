const account = {
  _balance: 100,
  reads: 0,
  get balance() {
    this.reads++
    return this._balance
  },
  set balance(value) {
    if (value < 0) {
      console.log('rejected', value)
      return
    }
    this._balance = value
  },
}

account.balance = -5
account.balance = 50
console.log(account.balance)
console.log(account.reads)

const copy = { ...account }
console.log(copy.reads)
copy.balance = -1
console.log(copy.balance)

console.log(JSON.stringify(account))
