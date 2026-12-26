import {expect, test} from '@playwright/test'

test('sumar desde 98 alcanza 99 y respeta el máximo al repetir', async ({page}) => {
  await page.goto('./')
  await expect(page.locator('output')).toHaveText('100,00 €')
  await page.evaluate(() => localStorage.setItem('bag', '[98,0,0,0,0,0]'))
  await page.reload()
  const total = page.locator('output')
  await expect(total).toHaveText('9800,00 €')
  const plus = page.getByLabel('Sumar', {exact:true})
  await plus.click()
  await expect(total).toHaveText('9900,00 €')
  await plus.click()
  await page.getByLabel('Añadir Orbit One').click()
  await page.reload()
  await expect(total).toHaveText('9900,00 €')
  await page.getByLabel('Restar').click()
  await expect(total).toHaveText('9800,00 €')
})

for (const width of [1440, 360]) {
  for (const empty of [false, true]) {
    test(`aviso a ${width}px con carrito ${empty ? 'vacío' : 'con productos'}`, async ({page}) => {
      await page.setViewportSize({width, height: 800})
      await page.goto('./')
      const bag = page.locator('#bag')
      if (empty) await bag.getByText('Eliminar').click()
      await expect(bag.locator('output')).toHaveText(empty ? '0,00 €' : '100,00 €')
      await expect(bag.locator('footer').filter({hasText: /^Envío\s*Gratis$/})).toBeVisible()
      const notice = bag.locator('footer:has(output) + p')
      await expect(notice).toHaveText('🚚 Envío gratuito en toda la península')
      await expect(bag.locator('footer:has(output) + p + button')).toHaveText(/Restablecer carrito/)
      await notice.scrollIntoViewIfNeeded()
      await expect(notice).toBeVisible()
      await expect(notice).toBeInViewport({ratio: 1})
      const reference = bag.locator('p').filter({hasText: 'Sin pagos reales'})
      for (const property of ['font-family','font-size','font-weight','line-height','color','text-align']) {
        await expect(notice).toHaveCSS(property, await reference.evaluate(
          (el, key) => getComputedStyle(el).getPropertyValue(key), property))
      }
      const layout = await notice.evaluate(el => {
        const bounds = el.parentElement!.getBoundingClientRect()
        const above = el.previousElementSibling!.getBoundingClientRect()
        const below = el.nextElementSibling!.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(el)
        const text = range.getBoundingClientRect()
        range.setEnd(el.firstChild!, '🚚'.length)
        const icon = range.getBoundingClientRect()
        return {
          icon: icon.width > 0 && icon.height > 0,
          inside: text.left >= bounds.left && text.right <= bounds.right &&
            el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
          separated: above.bottom <= text.top && text.bottom <= below.top,
          fits: document.documentElement.scrollWidth <= innerWidth
        }
      })
      expect(layout).toEqual({icon:true, inside:true, separated:true, fits:true})
    })
  }
}

test('restar hasta cero, repetir altas y conservar importes por línea', async ({page}) => {
  await page.goto('./')
  const bag = page.locator('#bag')
  const total = bag.locator('output')
  await bag.getByLabel('Restar').click()
  await expect(total).toHaveText('0,00 €')
  await expect(bag.getByLabel('Restar')).toHaveCount(0)
  await page.reload()
  await expect(bag.getByText('Tu carrito está vacío.')).toBeVisible()
  const add = page.getByLabel('Añadir Pulse Mini')
  await add.click()
  await expect(total).toHaveText('49,99 €')
  await add.click()
  await expect(total).toHaveText('99,98 €')
  await page.getByLabel('Añadir Glide S').click()
  await page.reload()
  await expect(bag.locator('.line').filter({hasText:'Pulse Mini'})).toContainText('99,98 €')
  await expect(bag.locator('.line').filter({hasText:'Glide S'})).toContainText('50,00 €')
  await expect(total).toHaveText('149,98 €')
  await bag.locator('.line').filter({hasText:'Pulse Mini'}).getByLabel('Restar').click()
  await expect(total).toHaveText('99,99 €')
  await bag.getByText('Restablecer carrito').click()
  await bag.getByText('Restablecer carrito').click()
  await page.reload()
  await expect(bag.locator('.line')).toHaveCount(1)
  await expect(bag.locator('.line')).toContainText('Orbit One')
  await expect(total).toHaveText('100,00 €')
})
