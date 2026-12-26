import {afterEach, expect, test, vi} from 'vitest'
import {euros, restore, total} from '../src/catalog'

afterEach(() => { vi.unstubAllGlobals() })

test.each([
  [[0,0,0,0,0,0], 0, '0,00 €'],
  [[1,0,0,0,0,0], 10000, '100,00 €'],
  [[2,0,0,0,0,0], 20000, '200,00 €'],
  [[0,1,0,0,0,0], 4999, '49,99 €'],
  [[0,2,1,0,0,0], 14998, '149,98 €'],
  [[0,99,0,0,0,0], 494901, '4949,01 €'],
] as const)('restaura y recalcula %j sin añadir portes', (bag, cents, formatted) => {
  vi.stubGlobal('localStorage', {getItem: () => JSON.stringify(bag)})
  const restored = restore()
  expect(restored).toEqual(bag)
  expect(total(restored)).toBe(cents)
  expect(euros(total(restored)).replace(/\s/g, ' ')).toBe(formatted)
  expect(restored).toEqual(bag)
})

test.each([null, '{', '{}', '[1]', '[-1,0,0,0,0,0]', '[0,100,0,0,0,0]',
  '[0,0,0,0,0,1.5]', '[0,"1",0,0,0,0]'])('recupera el carrito inicial ante %s', raw => {
  vi.stubGlobal('localStorage', {getItem: () => raw})
  expect(restore()).toEqual([1,0,0,0,0,0])
})
