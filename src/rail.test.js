// npm test
import assert from 'node:assert'
import test from 'node:test'
import { atSize, bundlePrice, dollars, finalPrice, findCoupon } from './products.js'
import { pickItem, railOffset } from './rail.js'

test('kursor yang diam berakhir di satu baju, tidak berkedip', () => {
  const homes = [-150, -75, 0, 75, 150], front = 200, push = 65
  assert.deepEqual([0, 1, 2].map((i) => railOffset(i, 1, push)), [-65, 0, 65])
  assert.equal(pickItem(5, homes, -1, front, push), 2)
  for (let start = -1; start < homes.length; start++) {
    for (let x = -300; x <= 300; x++) {
      let active = start
      for (let i = 0; i < homes.length; i++) active = pickItem(x, homes, active, front, push)
      assert.equal(pickItem(x, homes, active, front, push), active, `x=${x}, awal=${start}`)
    }
  }
})

test('harga setelah diskon dan kupon', () => {
  assert.equal(finalPrice({ price: 89 }), 89)
  assert.equal(finalPrice({ price: 89, discount: 20 }), 71.2)
  assert.equal(finalPrice({ price: 95, discount: 15 }, 10), 72.68)
  assert.equal(finalPrice(atSize({ price: 130, sizeStep: 5, discount: 15 }, 4)), 127.5)
  assert.equal(finalPrice(atSize({ price: 89 }, 3)), 89)
  assert.deepEqual(bundlePrice([{ price: 89, discount: 20 }, { price: 110, discount: 15 }, { price: 140 }]), { total: 304.7, before: 339 })
  assert.equal(dollars(71.2), '$71.20')
  assert.equal(dollars(89), '$89')
})

test('kupon', () => {
  assert.deepEqual(findCoupon(' unknown10 '), { code: 'UNKNOWN10', percent: 10 })
  for (const bad of ['', 'SALAH', 'constructor', '__proto__']) assert.equal(findCoupon(bad), null)
})
