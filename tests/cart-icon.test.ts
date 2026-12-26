import {afterEach, expect, test, vi} from 'vitest'
import {restore, total} from '../src/catalog'

afterEach(() => { vi.unstubAllGlobals() })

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
