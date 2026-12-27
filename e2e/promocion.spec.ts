import {expect, test, type Page} from '@playwright/test'

const code = 'NEXTGEN20'
const field = (page: Page) => page.getByRole('textbox', {name: /código de descuento/i})
const button = (page: Page) => page.getByRole('button', {name: /aplicar cupón/i})
const status = (page: Page) => page.locator('#bag form [role=status]')

async function apply(page: Page, value = code) {
  await field(page).fill(value)
  await button(page).click()
}

async function summary(page: Page, payable: string, saving?: string, subtotal?: string) {
  const bag = page.locator('#bag')
  const amount = bag.locator('output')
  await expect(amount).toBeVisible()
  await expect(amount).toHaveText(payable + ' €')
  await expect(bag.locator('footer').filter({hasText: /^Envío\s*Gratis$/})).toBeVisible()
  const row = bag.locator('footer').filter({hasText: /^Ahorro/})
  if (!saving) {
    await expect(row).toHaveCount(0)
    await expect(status(page)).not.toContainText(/aplicado/i)
    return
  }
  await expect(row).toBeVisible()
  await expect(row.locator('b')).toHaveText('−' + saving + ' €')
  await expect(bag.locator('footer').filter({hasText: /^Subtotal/}).locator('b')).toHaveText(subtotal + ' €')
  await expect(status(page)).toBeVisible()
  await expect(status(page)).toHaveText('NEXTGEN20 aplicado · 20 %')
}

test.beforeEach(async ({page}) => {
  await page.goto('./')
})

test('CA-1, 3, 6 y 8 · acción accesible, icono NXG y descuento único', async ({page}) => {
  await expect(field(page)).toBeVisible()
  await expect(button(page)).toHaveText(/Aplicar cupón/i)
  const icon = button(page).locator('svg')
  await expect(icon).toBeVisible()
  await expect(icon.locator('path')).toBeVisible()
  await expect(icon).toHaveAttribute('aria-hidden', 'true')
  for (const attr of ['stroke', 'stroke-width', 'viewBox']) {
    await expect(icon).toHaveAttribute(attr, (await page.locator('header a svg').getAttribute(attr))!)
  }
  for (let i = 0; i < 3; i++) {
    await apply(page)
    await summary(page, '80,00', '20,00', '100,00')
  }
  await page.getByText(/Restablecer carrito/).click()
  await expect(field(page)).toHaveValue('')
  await summary(page, '100,00')
})

test('CA-2, 4, 5 y 9 · vacío, mínimo exacto, mezcla y eliminación', async ({page}) => {
  await page.getByText('Eliminar').click()
  await apply(page)
  await summary(page, '0,00')
  await page.getByLabel('Añadir Glide S').click()
  await apply(page)
  await summary(page, '40,00', '10,00', '50,00')
  await page.getByLabel('Añadir Pulse Mini').click()
  await summary(page, '79,99', '20,00', '99,99')
  await page.locator('.line').filter({hasText:'Glide S'}).getByText('Eliminar').click()
  await summary(page, '49,99')
  await apply(page)
  await expect(status(page)).toContainText(/mínimo de 50,00\s*€/)
  await summary(page, '49,99')
  await page.getByLabel('Sumar', {exact:true}).click()
  await apply(page)
  await summary(page, '79,98', '20,00', '99,98')
  await page.getByLabel('Sumar', {exact:true}).click()
  await summary(page, '119,98', '29,99', '149,97')
  await page.getByLabel('Restar', {exact:true}).click()
  await summary(page, '79,98', '20,00', '99,98')
  await page.getByLabel('Restar', {exact:true}).click()
  await summary(page, '49,99')
})

for (const value of ['', 'OTRO']) {
  test('CA-10 · código ' + (value || 'vacío'), async ({page}) => {
    await apply(page, value)
    await expect(status(page)).toContainText(/no válido/i)
    await summary(page, '100,00')
  })
}

for (const timezoneId of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
  test.describe(timezoneId, () => {
    test.use({timezoneId})
    test('CA-7 · sigue vigente en 2100', async ({page}) => {
      await page.clock.setFixedTime(new Date('2100-01-01T00:00:00Z'))
      await page.reload()
      await apply(page)
      await summary(page, '80,00', '20,00', '100,00')
    })
  })
}

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test('CA-11 y CA-12 · confirmación inmediata con ' + reducedMotion, async ({page}) => {
    await page.emulateMedia({reducedMotion})
    for (const [index, value] of ['OTRO', code, code].entries()) {
      await field(page).fill(value)
      const observed = await button(page).evaluate(async node => {
        const bag = node.closest('aside')!
        const starts: string[] = []
        const record = (event: Event) => { starts.push(event.type) }
        bag.addEventListener('animationstart', record, true)
        bag.addEventListener('transitionrun', record, true)
        // Leer el primer cambio de React antes del siguiente fotograma.
        if (!(node instanceof HTMLButtonElement)) throw new Error('Se esperaba un botón')
        node.click()
        await Promise.resolve()
        const read = (selector: string) => bag.querySelector<HTMLElement>(selector)?.innerText.replace(/\s+/g, ' ')
        const total = read('output')
        const saving = read('.savings b')
        const message = read('form [role=status]')
        const effects = bag.getAnimations({subtree:true}).map(animation => {
          const effect = animation.effect as KeyframeEffect
          const timing = effect.getComputedTiming()
          return {
            confirmation: !!effect.target?.closest('[role=status]'),
            iterations: timing.iterations,
            duration: Number(timing.endTime) / animation.playbackRate,
            frames: effect.getKeyframes().length
          }
        })
        await new Promise(resolve => setTimeout(resolve, 550))
        bag.removeEventListener('animationstart', record, true)
        bag.removeEventListener('transitionrun', record, true)
        return {total, saving, message, effects, starts}
      })
      expect(observed.total).toBe(index ? '80,00 €' : '100,00 €')
      expect(observed.saving).toBe(index ? '−20,00 €' : undefined)
      if (index) {
        expect(observed.message).toBe('NEXTGEN20 aplicado · 20 %')
        await summary(page, '80,00', '20,00', '100,00')
      }
      if (index === 1 && reducedMotion === 'no-preference') {
        expect(observed.starts).toEqual(['animationstart'])
        expect(observed.effects).toHaveLength(1)
        const effect = observed.effects[0]
        expect(effect.confirmation).toBe(true)
        expect(effect.iterations).toBe(1)
        expect(effect.frames).toBeGreaterThan(1)
        expect(effect.duration).toBeGreaterThan(0)
        expect(effect.duration).toBeLessThanOrEqual(500)
      } else {
        expect(observed.effects).toEqual([])
        expect(observed.starts).toEqual([])
      }
    }
  })
}
