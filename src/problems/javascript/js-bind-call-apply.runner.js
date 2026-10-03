// The runner sits in one block so its own names never clash with yours.
{
  const _ours = new WeakSet()
  const _error = (message) => {
    const error = new Error(message)
    _ours.add(error)
    return error
  }

  const _fmt = (value) => {
    if (typeof value === 'string') return JSON.stringify(value)
    if (value === undefined) return 'undefined'
    if (value === globalThis) return 'globalThis'
    if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`
    if (value instanceof Error) return _ours.has(value) ? `${value.name}: ${value.message}` : value.name
    if (Array.isArray(value)) return `[${value.map(_fmt).join(', ')}]`
    if (value && typeof value === 'object') {
      const keys = Object.keys(value)
      return keys.length === 0 ? '{}' : `{ ${keys.map((key) => `${key}: ${_fmt(value[key])}`).join(', ')} }`
    }
    return String(value)
  }

  // While your code runs, the built-ins it must not lean on throw instead.
  const _proto = Function.prototype
  const _real = { call: _proto.call, apply: _proto.apply, bind: _proto.bind, reflectApply: Reflect.apply }
  let _used = null
  const _forbid = (name) =>
    function () {
      _used = _used ?? name
      throw _error(`${name} is off limits here`)
    }

  /** Runs one piece of your code with the built-ins switched off. Never throws. */
  const _run = (body) => {
    _used = null
    _proto.call = _forbid('Function.prototype.call')
    _proto.apply = _forbid('Function.prototype.apply')
    _proto.bind = _forbid('Function.prototype.bind')
    Reflect.apply = _forbid('Reflect.apply')
    let outcome
    try {
      outcome = { value: body() }
    } catch (error) {
      outcome = { error }
    } finally {
      _proto.call = _real.call
      _proto.apply = _real.apply
      _proto.bind = _real.bind
      Reflect.apply = _real.reflectApply
    }
    // A starter stub still in place stops the run, so the judge can name it.
    if (outcome.error instanceof Error && /^not implemented\b/i.test(outcome.error.message)) throw outcome.error
    if (_used) outcome.used = _used
    return outcome
  }

  const _says = (outcome) => {
    if (outcome.used) return `used ${outcome.used}, which is not allowed`
    if ('error' in outcome) return `threw ${_fmt(outcome.error)}`
    return `-> ${_fmt(outcome.value)}`
  }

  const _symbols = (object) => Object.getOwnPropertySymbols(object).length
  const _keys = (object) => `[${Object.keys(object).join(', ')}]`

  // Judge functions. None of them is yours, and none uses call, apply or bind.
  function describe(greeting, punctuation) {
    return `${greeting}, ${this.name}${punctuation ?? ''}`
  }
  function getThis() {
    return this
  }
  function collect(...args) {
    return args
  }
  function sum(...numbers) {
    let total = this && typeof this.base === 'number' ? this.base : 0
    for (const n of numbers) total += n
    return total
  }
  function peek() {
    return `fn=${_fmt(this.fn)} keys=${_keys(this)}`
  }
  function explode(message) {
    throw _error(message)
  }

  const _cases = {
    // ------------------------------------------------------------ level 1
    'call-this-and-args': () => {
      const ada = { name: 'Ada' }
      emit(`call describe on Ada ${_says(_run(() => describe.myCall(ada, 'Hi', '!')))}`)
      emit(`call describe on Grace ${_says(_run(() => describe.myCall({ name: 'Grace' }, 'Hello')))}`)
      emit(`call collect ${_says(_run(() => collect.myCall(ada, 1, 'two', null, undefined, [3])))}`)
    },
    'call-null-context': () => {
      const before = _symbols(globalThis)
      for (const [label, context] of [['null', null], ['undefined', undefined]]) {
        emit(`call getThis with ${label} ${_says(_run(() => getThis.myCall(context)))}`)
      }
      emit(`call getThis with no arguments ${_says(_run(() => getThis.myCall()))}`)
      emit(`call left ${_symbols(globalThis) - before} extra symbol keys on globalThis`)
    },
    'call-primitive-context': () => {
      const seen = []
      const record = function () {
        seen.push(this)
        return typeof this
      }
      for (const [label, context] of [['5', 5], ['"hi"', 'hi'], ['true', true]]) {
        emit(`call on ${label} sees typeof this ${_says(_run(() => record.myCall(context)))}`)
      }
      emit(`call this instanceof Number ${seen[0] instanceof Number}, valueOf ${_fmt(seen[0]?.valueOf())}`)
      emit(`call this instanceof String ${seen[1] instanceof String}, length ${_fmt(seen[1]?.length)}`)
      emit(`call this instanceof Boolean ${seen[2] instanceof Boolean}, valueOf ${_fmt(seen[2]?.valueOf())}`)
    },
    'call-leaves-no-trace': () => {
      const context = { fn: 'mine', name: 'ctx' }
      emit(`call peek ${_says(_run(() => peek.myCall(context)))}`)
      emit(`call afterwards fn=${_fmt(context.fn)} keys=${_keys(context)} symbols=${_symbols(context)}`)
    },
    'call-cleans-up-after-throw': () => {
      const context = { name: 'ctx' }
      const outcome = _run(() => explode.myCall(context, 'inside'))
      emit(`call explode ${_says(outcome)}`)
      emit(`call afterwards keys=${_keys(context)} symbols=${_symbols(context)}`)
    },
    'call-return-values': () => {
      const box = { base: 10 }
      emit(`call sum ${_says(_run(() => sum.myCall(box, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10)))}`)
      emit(`call sum with no numbers ${_says(_run(() => sum.myCall(box)))}`)
      const nothing = function () {}
      emit(`call a function that returns nothing ${_says(_run(() => nothing.myCall(box)))}`)
      const same = function () {
        return this
      }
      emit(`call returns the context itself ${_run(() => same.myCall(box)).value === box}`)
    },
    'call-nested': () => {
      const context = { step: 1 }
      const factorial = function (n) {
        return n <= 1 ? this.step : n * factorial.myCall(this, n - 1)
      }
      emit(`call factorial 5 ${_says(_run(() => factorial.myCall(context, 5)))}`)
      emit(`call afterwards keys=${_keys(context)} symbols=${_symbols(context)}`)
      const outer = function () {
        return `${this.name}+${describe.myCall({ name: 'inner' }, 'hi')}`
      }
      emit(`call nested on two contexts ${_says(_run(() => outer.myCall({ name: 'outer' })))}`)
    },
    'call-function-context': () => {
      function host() {}
      host.name2 = 'host'
      const read = function () {
        return `${typeof this} ${this.name2}`
      }
      emit(`call with a function as context ${_says(_run(() => read.myCall(host)))}`)
      emit(`call afterwards symbols=${_symbols(host)}`)
    },
    'call-not-a-function': () => {
      const holder = { borrowed: Function.prototype.myCall }
      emit(`call on a plain object ${_says(_run(() => holder.borrowed({})))}`)
      const other = { borrowed: Function.prototype.myApply }
      emit(`apply on a plain object ${_says(_run(() => other.borrowed({}, [])))}`)
    },
    'apply-arrays': () => {
      const box = { base: 100 }
      emit(`apply sum ${_says(_run(() => sum.myApply(box, [1, 2, 3])))}`)
      emit(`apply describe ${_says(_run(() => describe.myApply({ name: 'Lin' }, ['Hey', '?'])))}`)
      emit(`apply collect keeps undefined, 0 and empty string ${_says(_run(() => collect.myApply(null, [undefined, 0, ''])))}`)
      emit(`apply getThis on null ${_says(_run(() => getThis.myApply(null, [])))}`)
    },
    'apply-missing-args': () => {
      emit(`apply collect with no array ${_says(_run(() => collect.myApply({})))}`)
      emit(`apply collect with null ${_says(_run(() => collect.myApply({}, null)))}`)
      emit(`apply collect with undefined ${_says(_run(() => collect.myApply({}, undefined)))}`)
    },
    'apply-array-like': () => {
      emit(`apply collect with an array-like ${_says(_run(() => collect.myApply(null, { length: 2, 0: 'a', 1: 'b' })))}`)
      const viaArguments = function () {
        return collect.myApply(null, arguments)
      }
      emit(`apply collect with arguments ${_says(_run(() => viaArguments(7, 8, 9)))}`)
      emit(`apply collect with an empty array-like ${_says(_run(() => collect.myApply(null, { length: 0 })))}`)
    },
    'apply-bad-args': () => {
      emit(`apply with a number ${_says(_run(() => collect.myApply(null, 5)))}`)
      emit(`apply with a string ${_says(_run(() => collect.myApply(null, 'ab')))}`)
      emit(`apply with a boolean ${_says(_run(() => collect.myApply(null, true)))}`)
    },

    // ------------------------------------------------------------ level 2
    'bind-basic': () => {
      const bound = _run(() => describe.myBind({ name: 'Ada' }, 'Hello')).value
      emit(`bind returns ${typeof bound}`)
      emit(`bind call with "?" ${_says(_run(() => bound('?')))}`)
      emit(`bind call with nothing ${_says(_run(() => bound()))}`)
    },
    'bind-partial': () => {
      const add3 = function (a, b, c) {
        return `${a}+${b}+${c}=${a + b + c}`
      }
      const one = _run(() => add3.myBind(null, 1)).value
      const two = _run(() => add3.myBind(null, 1, 2)).value
      const three = _run(() => add3.myBind(null, 1, 2, 3)).value
      emit(`bind one fixed ${_says(_run(() => one(2, 3)))}`)
      emit(`bind two fixed ${_says(_run(() => two(3)))}`)
      emit(`bind three fixed, extra ignored by add3 ${_says(_run(() => three(4)))}`)
      const all = _run(() => collect.myBind(null, 'x', 'y')).value
      emit(`bind extra arguments come after ${_says(_run(() => all(1, 2)))}`)
    },
    'bind-fixed-this': () => {
      const bound = _run(() => describe.myBind({ name: 'Ada' }, 'Hi')).value
      const other = { name: 'Other', method: bound }
      emit(`bind called as a method of Other ${_says(_run(() => other.method()))}`)
      emit(`bind called through myCall on Other ${_says(_run(() => bound.myCall(other)))}`)
      emit(`bind called through myApply on Other ${_says(_run(() => bound.myApply(other, ['!'])))}`)
    },
    'bind-twice': () => {
      const first = _run(() => collect.myBind({ name: 'A' }, 1)).value
      const second = _run(() => first.myBind({ name: 'B' }, 2)).value
      emit(`bind twice, arguments ${_says(_run(() => second(3)))}`)
      const whoFirst = _run(() => describe.myBind({ name: 'first' }, 'Hi')).value
      const whoSecond = _run(() => whoFirst.myBind({ name: 'second' })).value
      emit(`bind twice, this ${_says(_run(() => whoSecond('.')))}`)
    },
    'bind-fresh-arguments': () => {
      const bound = _run(() => collect.myBind(null, 'fixed')).value
      emit(`bind first call ${_says(_run(() => bound(1)))}`)
      emit(`bind second call ${_says(_run(() => bound(2, 3)))}`)
      emit(`bind third call ${_says(_run(() => bound()))}`)
    },
    'bind-null-and-primitive': () => {
      const onNull = _run(() => getThis.myBind(null)).value
      emit(`bind on null ${_says(_run(() => onNull()))}`)
      const onSeven = _run(() => getThis.myBind(7)).value
      const seen = _run(() => onSeven()).value
      emit(`bind on 7 sees ${typeof seen}, instanceof Number ${seen instanceof Number}, valueOf ${_fmt(seen?.valueOf())}`)
    },
    'bind-as-callback': () => {
      const tag = function (item, index) {
        return `${this.prefix}${item}@${index}`
      }
      const bound = _run(() => tag.myBind({ prefix: '#' })).value
      emit(`bind as a map callback ${_says(_run(() => ['a', 'b', 'c'].map(bound)))}`)
      const counter = { count: 0 }
      const bump = function () {
        this.count += 1
        return this.count
      }
      const handler = _run(() => bump.myBind(counter)).value
      const listeners = [handler, handler, handler]
      emit(`bind as a stored handler ${_says(_run(() => listeners.map((listener) => listener())))}`)
      emit(`bind counter afterwards ${counter.count}, keys=${_keys(counter)} symbols=${_symbols(counter)}`)
    },
    'bind-lazy-and-errors': () => {
      let runs = 0
      const counted = function () {
        runs += 1
        return runs
      }
      const bound = _run(() => counted.myBind(null)).value
      emit(`bind did not run fn yet: runs=${runs}`)
      emit(`bind first call ${_says(_run(() => bound()))}`)
      const failing = _run(() => explode.myBind({}, 'bound boom')).value
      emit(`bind throwing fn ${_says(_run(() => failing()))}`)
    },
    'bind-not-a-function': () => {
      const holder = { borrowed: Function.prototype.myBind }
      emit(`bind on a plain object ${_says(_run(() => holder.borrowed({})))}`)
    },

    // ------------------------------------------------------------ level 3
    'new-basic': () => {
      function Point(x, y) {
        this.x = x
        this.y = y
        this.sawContext = this === context
      }
      Point.prototype.sum = function () {
        return this.x + this.y
      }
      const context = { label: 'ctx' }
      const Bound = _run(() => Point.myBind(context, 1)).value
      const made = _run(() => new Bound(2))
      emit(`new Bound(2) ${_says(made)}`)
      const point = made.value
      emit(`new instanceof Point ${point instanceof Point}, instanceof Bound ${_run(() => point instanceof Bound).value}`)
      emit(`new sum() ${_says(_run(() => point.sum()))}`)
      emit(`new constructor is Point ${point?.constructor === Point}`)
      emit(`new context untouched keys=${_keys(context)}`)
    },
    'new-returned-object': () => {
      function Factory(tag) {
        this.ignored = true
        return { made: tag }
      }
      function Primitive(v) {
        this.v = v
        return 5
      }
      const BoundFactory = _run(() => Factory.myBind({ label: 'ctx' }, 'by return')).value
      emit(`new returns the constructor's object ${_says(_run(() => new BoundFactory()))}`)
      const BoundPrimitive = _run(() => Primitive.myBind(null)).value
      emit(`new ignores a returned primitive ${_says(_run(() => new BoundPrimitive(1)))}`)
    },
    'new-class': () => {
      class Animal {
        constructor(name, sound) {
          this.name = name
          this.sound = sound
        }
        speak() {
          return `${this.name} says ${this.sound}`
        }
      }
      const Dog = _run(() => Animal.myBind(null, 'Rex')).value
      const made = _run(() => new Dog('woof'))
      emit(`new Dog("woof") ${_says(made)}`)
      emit(`new speak() ${_says(_run(() => made.value.speak()))}`)
      emit(`new instanceof Animal ${made.value instanceof Animal}, instanceof Dog ${_run(() => made.value instanceof Dog).value}`)
      emit(`new calling Dog without new ${_says(_run(() => Dog('bark')))}`)
    },
    'new-arrow': () => {
      const arrow = (a, b) => `${a}${b}`
      const Bound = _run(() => arrow.myBind(null, 'x')).value
      emit(`new plain call still works ${_says(_run(() => Bound('y')))}`)
      emit(`new on a bound arrow ${_says(_run(() => new Bound('y')))}`)
    },
    'new-still-callable': () => {
      function Account(owner) {
        this.owner = owner
        return this
      }
      const context = { label: 'ctx' }
      const Bound = _run(() => Account.myBind(context, 'kim')).value
      emit(`new plain call uses the bound context ${_says(_run(() => Bound()))}`)
      emit(`new context now keys=${_keys(context)} symbols=${_symbols(context)}`)
      const fresh = _run(() => new Bound())
      emit(`new call makes a fresh object ${_says(fresh)}, is context ${fresh.value === context}`)
    },
    'new-double-bound': () => {
      function Triple(a, b, c) {
        this.parts = [a, b, c]
      }
      const once = _run(() => Triple.myBind({ label: 'one' }, 1)).value
      const twice = _run(() => once.myBind({ label: 'two' }, 2)).value
      const made = _run(() => new twice(3))
      emit(`new on a twice bound function ${_says(made)}`)
      emit(`new instanceof Triple ${made.value instanceof Triple}`)
    },
    'new-method-on-instance': () => {
      function Widget(size) {
        this.size = size
      }
      const context = { label: 'ctx' }
      const Bound = _run(() => Widget.myBind(context, 3)).value
      const widget = _run(() => new Bound()).value
      // Called as a method of an instance, without new: still a plain call.
      widget.rebuild = Bound
      emit(`new plain call through an instance ${_says(_run(() => widget.rebuild()))}`)
      emit(`new context keys=${_keys(context)}, widget size ${widget.size}`)
    },
  }

  try {
    for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
      const _parts = _raw.trim().split(/\s+/).filter(Boolean)
      if (_parts.length === 0) continue
      const _cmd = _parts[0]
      if (_cmd === 'Case') {
        // Case <name>: run one scenario. Each prints what your code did.
        const _scenario = _cases[_parts[1]]
        if (!_scenario) throw new Error('Unknown case: ' + _parts[1])
        _scenario()
      } else {
        throw new Error('Unknown command: ' + _cmd)
      }
    }
  } finally {
    // The judge may run the next submission in this same process.
    delete Function.prototype.myCall
    delete Function.prototype.myApply
    delete Function.prototype.myBind
  }
}
