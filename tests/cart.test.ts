import {test, expect} from 'vitest'
import {products,total,initial,euros} from '../src/catalog'
test('catálogo y carrito en céntimos',()=>{
 expect(products).toHaveLength(6)
 expect(total(initial)).toBe(10000)
 expect(euros(total([0,2,1,0,0,0]))).toMatch(/149,98\s€/)
})
