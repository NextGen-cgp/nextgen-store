import {describe, expect, it, vi} from 'vitest'
import {discount, total} from '../src/catalog'

const code = 'NEXTGEN20'

describe('NEXTGEN20 en céntimos', () => {
  it.each([
    [0, 0, 0], [4999, 0, 4999], [5000, 1000, 4000],
    [5002, 1000, 4002], [5003, 1001, 4002],
    [9998, 2000, 7998], [10000, 2000, 8000]
  ])('CA-2 a CA-5 · subtotal %i', (subtotal, saving, payable) => {
    const amount = discount(subtotal, code)
    expect([amount, subtotal - amount]).toEqual([saving, payable])
  })

  it('CA-5 y CA-9 · redondea una vez sobre el conjunto y recalcula', () => {
    // Tres unidades a 49,99 por separado darían 30,00 de ahorro.
    for (const [units, glide, expected, saving] of [
      [3, 1, 19997, 3999], [3, 0, 14997, 2999],
      [2, 0, 9998, 2000], [1, 0, 4999, 0]
    ]) {
      const subtotal = total([0, units, glide, 0, 0, 0])
      expect(subtotal).toBe(expected)
      expect(discount(subtotal, code)).toBe(saving)
    }
  })

  it('CA-6 · repetición y exclusión de otra promoción', () => {
    for (const active of [false, false, true, true, false]) {
      expect(discount(10000, code, active)).toBe(active ? 0 : 2000)
    }
  })

  it.each(['', '   ', 'NEXTGEN', 'NEXTGEN200', 'OTRO'])('CA-10 · rechaza "%s"', value => {
    expect(discount(10000, value)).toBe(0)
  })

  it('CA-7 · sin fecha de inicio ni vencimiento', () => {
    vi.useFakeTimers()
    try {
      for (const date of ['1999-12-31T23:59:59-08:00', '2100-01-01T00:00:00+14:00', '2200-06-30T12:00:00Z']) {
        vi.setSystemTime(new Date(date))
        expect(discount(5000, code)).toBe(1000)
      }
    } finally {
      vi.useRealTimers()
    }
  })
})
