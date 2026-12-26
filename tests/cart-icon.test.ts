import {afterEach, expect, test, vi} from 'vitest'
import {restore, total} from '../src/catalog'

afterEach(() => { vi.unstubAllGlobals() })

test('restaurar tras un error recupera las cantidades válidas sin acumular lecturas', () => {
  const getItem = vi.fn()
    .mockReturnValueOnce('[98,1,0,0,0,0]')
    .mockReturnValueOnce('[100,1,0,0,0,0]')
    .mockReturnValue('[99,1,0,0,0,0]')
  vi.stubGlobal('localStorage', {getItem})
  for (const [orbit, pulse, cents] of [[98,1,984999], [1,0,10000], [99,1,994999], [99,1,994999]]) {
    const bag = restore()
    expect(bag).toEqual([orbit,pulse,0,0,0,0])
    expect(total(bag)).toBe(cents)
  }
})

test('el máximo por producto admite seis líneas completas y se recalcula al vaciar', () => {
  const getItem = vi.fn().mockReturnValueOnce('[99,99,99,99,99,99]')
    .mockReturnValueOnce('[0,0,0,0,0,0]')
  vi.stubGlobal('localStorage', {getItem})
  const full = restore()
  expect(full).toEqual([99,99,99,99,99,99])
  expect(total(full)).toBe(56799 * 99)
  expect(total(restore())).toBe(0)
  expect(total(full)).toBe(56799 * 99)
})

test('un error de lectura recupera la unidad inicial', () => {
  vi.stubGlobal('localStorage', {getItem() { throw new Error('Acceso denegado') }})
  expect(restore()).toEqual([1,0,0,0,0,0])
})
