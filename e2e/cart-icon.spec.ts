import {expect, test, type Page} from '@playwright/test'

const link = (page: Page) => page.getByRole('banner').getByRole('link')

async function counter(page: Page, units: number) {
  const cart = link(page)
  await expect(cart).toBeVisible()
  await expect(cart).toHaveText(`Mi carrito ${units}`, {useInnerText:true})
  await expect(cart).toHaveAccessibleName(new RegExp(`^Mi carrito\\s+${units}$`))
}

for (const width of [320, 360, 400, 401, 800, 801, 1440]) {
  test(`CA-1/2/6 · icono, texto y contador a la derecha a ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height:800})
    await page.addInitScript(() => localStorage.setItem('bag', '[99,99,99,99,99,99]'))
    await page.goto('./')
    await counter(page, 594)
    const header = page.getByRole('banner')
    await expect(header.locator('strong')).toHaveText('◩ NXG / Store')
    await expect(header.locator('small')).toBeVisible({visible:width > 800})
    const cart = link(page)
    await expect(cart).toBeInViewport({ratio:1})
    const icon = cart.locator('svg')
    await expect(icon).toBeVisible()
    await expect(icon.locator('path')).toBeVisible()
    await expect(icon.locator('circle')).toHaveCount(2)
    const drawing = await icon.evaluate(svg => {
      const basket = svg.querySelector('path')!
      const bounds = basket.getBoundingClientRect()
      const wheels = Array.from(svg.querySelectorAll('circle'), wheel => wheel.getBoundingClientRect())
        .sort((a,b) => a.left - b.left)
      const painted = (part: SVGElement) => {
        const style = getComputedStyle(part)
        return part.checkVisibility({opacityProperty:true, visibilityProperty:true}) &&
          ((style.stroke !== 'none' && parseFloat(style.strokeWidth) > 0 && Number(style.strokeOpacity) > 0) ||
           (style.fill !== 'none' && Number(style.fillOpacity) > 0))
      }
      return {
        painted: [basket, ...Array.from(svg.querySelectorAll('circle'))].every(painted),
        wheelsBelow: wheels.every(w => w.width > 0 && w.top >= bounds.bottom &&
          w.left >= bounds.left && w.right <= bounds.right) && wheels[0].right < wheels[1].left
      }
    })
    expect(drawing).toEqual({painted:true, wheelsBelow:true})
    const geometry = await cart.evaluate(el => {
      const bar = el.closest('header')!
      const box = el.getBoundingClientRect()
      const svg = el.querySelector('svg')!.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(el)
      range.setStartAfter(el.querySelector('svg')!)
      const text = range.getBoundingClientRect()
      const inside = (r: DOMRect) => r.width > 0 && r.height > 0 &&
        r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom
      return {
        rightGap: Math.abs(bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - box.right),
        separated: Array.from(bar.children).every(child => child === el || child.getBoundingClientRect().right <= box.left),
        aligned: inside(svg) && inside(text) && svg.right <= text.left &&
          svg.top < text.bottom && svg.bottom > text.top,
        visible: el.querySelector('svg')!.checkVisibility({opacityProperty:true, visibilityProperty:true})
      }
    })
    expect(geometry.rightGap).toBeLessThan(1)
    expect(geometry).toMatchObject({separated:true, aligned:true, visible:true})
  })
}

for (const action of ['clic', 'Enter']) {
  test(`CA-3/5 · acceso al resumen por ${action}`, async ({page}) => {
    await page.setViewportSize({width:360, height:740})
    await page.goto('./')
    await counter(page, 1)
    const cart = link(page)
    await expect(cart).toHaveAttribute('href', '#bag')
    await expect(cart.locator('svg')).toHaveAttribute('aria-hidden', 'true')
    await expect(cart.locator('svg')).toHaveAttribute('focusable', 'false')
    if (action === 'clic') await cart.locator('svg').click()
    else {
      await page.keyboard.press('Tab')
      await expect(cart).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', {name:'Añadir Orbit One'})).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(cart).toBeFocused()
      await page.keyboard.press('Enter')
    }
    await expect(page).toHaveURL(/#bag$/)
    await expect(page.locator('#bag:target h2')).toBeInViewport()
  })
}

test('CA-4/6 · unidades por línea, eliminación, cero y reinicio', async ({page}) => {
  await page.goto('./')
  await counter(page, 1)
  const add = page.getByRole('button', {name:'Añadir Pulse Mini'})
  await add.click()
  await counter(page, 2)
  await add.click()
  await counter(page, 3)
  const pulse = page.locator('#bag .line').filter({hasText:'Pulse Mini'})
  await pulse.getByLabel('Sumar').click()
  await counter(page, 4)
  await pulse.getByLabel('Restar').click()
  await counter(page, 3)
  await pulse.getByText('Eliminar').click()
  await counter(page, 1)
  await page.getByLabel('Restar').click()
  await counter(page, 0)
  await page.reload()
  await counter(page, 0)
  await page.getByRole('button', {name:/↺\s+Restablecer carrito/}).click()
  await counter(page, 1)
})

test('CA-4/6 · recuperación de datos corruptos y recálculo tras volver a cero', async ({page}) => {
  await page.goto('./')
  await counter(page, 1)
  await page.evaluate(() => localStorage.setItem('bag', '{'))
  await page.reload()
  await counter(page, 1)
  await expect(page.locator('output')).toHaveText('100,00 €')
  await page.getByRole('button', {name:'Eliminar'}).click()
  await counter(page, 0)
  await expect(page.locator('output')).toHaveText('0,00 €')
  await page.getByRole('button', {name:'Añadir Glide S'}).click()
  await counter(page, 1)
  await expect(page.locator('output')).toHaveText('50,00 €')
  await page.reload()
  await counter(page, 1)
  await expect(page.locator('output')).toHaveText('50,00 €')
})

test('CA-4 · el límite de 99 se aplica por producto', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('bag', '[98,1,0,0,0,0]'))
  await page.goto('./')
  await counter(page, 99)
  const plus = page.locator('.line').filter({hasText:'Orbit One'}).getByLabel('Sumar')
  for (let i = 0; i < 2; i++) {
    await plus.click()
    await counter(page, 100)
  }
})
