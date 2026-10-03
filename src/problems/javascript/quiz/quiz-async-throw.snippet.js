async function fails() {
  console.log('fails runs')
  throw new Error('boom')
}

async function returns() {
  return 'value'
}

const p = fails()
console.log('after fails()', p instanceof Promise)

p.catch((error) => console.log('caught', error.message))

returns().then((value) => console.log('got', value))

async function main() {
  try {
    await fails()
  } catch (error) {
    console.log('main caught', error.message)
  } finally {
    console.log('finally')
  }
  return 'main done'
}

main().then((value) => console.log(value))

console.log('sync end')
