import { expect, type Page, test } from '@playwright/test'
import { type PreviewServer, preview } from 'vite'

let server: PreviewServer
let origin: string

test.beforeAll(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Missing preview port')
  origin = `http://127.0.0.1:${address.port}`
})
test.afterAll(async () => server?.close())

const engine = /\/assets\/maplibre-gl-.*\.(js|css)$/
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }

async function compare(page: Page) {
  await expect(page.getByRole('button', { name: '4 of 14 within budget' })).toBeVisible()
  await page.getByRole('button', { name: /^Compare with 3\.25/ }).click()
  await expect(page.getByRole('button', { name: '10 of 14 within budget' })).toBeVisible()
}

for (const device of ['desktop', 'phone']) {
  test.describe(device, () => {
    if (device === 'phone') test.use(phone)
    test('compare, select and reverse without starting MapLibre', async ({ page }) => {
      const requests: string[] = []
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(origin)
      await compare(page)
      await expect(page.locator('[data-shift="entered"]')).toHaveCount(6)
      const rows = page.locator('button[data-area]')
      const ids = () =>
        rows.evaluateAll((items) => items.map((item) => item.getAttribute('data-area')))
      const entered = [
        'dorchester',
        'roslindale',
        'west-roxbury',
        'allston',
        'brighton',
        'south-boston',
      ]
      await page.getByRole('button', { name: /6 neighborhoods newly within/ }).click()
      expect(await ids()).toEqual(entered)
      await page.locator('[data-area="brighton"]').click()
      await page.getByRole('button', { name: 'Back to map' }).click()
      await expect(page.getByRole('combobox', { name: 'Neighborhood' })).toHaveValue('brighton')
      await page.getByRole('button', { name: 'Pin test rate' }).click()
      await page.getByRole('button', { name: '7.00%', exact: true }).click()
      await page.getByRole('button', { name: /6 neighborhoods newly over/ }).click()
      expect(await ids()).toEqual(entered.toReversed())
      expect(requests.filter((url) => engine.test(url))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    })
  })
}

test('the list still works when geography fails', async ({ page }) => {
  await page.route('**/geo/neighborhoods.geojson', (route) => route.abort())
  await page.goto(origin)
  await expect(page.getByText(/The map is unavailable/)).toBeVisible()
  await compare(page)
  await expect(page.locator('button[data-area]')).toHaveCount(25)
})

test('the data dialog links to the build’s third-party notices', async ({ page }) => {
  await page.goto(origin)
  await page.getByRole('button', { name: 'Data & assumptions', exact: true }).click()
  const link = page.getByRole('link', { name: 'Third-party notices' })
  await expect(link).toHaveAttribute('href', '/third-party-notices.txt')
  const response = await page.request.get(new URL('/third-party-notices.txt', origin).href)
  expect(response.ok()).toBeTruthy()
  expect(await response.text()).toContain('MapLibre contributors')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

// Choose a point on the SVG away from callouts so the first pointer goes to the map.
async function mapPoint(page: Page) {
  return page.getByRole('application').evaluate((svg) => {
    const box = svg.getBoundingClientRect()
    for (let dy = -60; dy <= 60; dy += 8) {
      const x = Math.round(box.x + box.width / 2)
      const y = Math.round(box.y + box.height / 2) + dy
      if ([-24, 0, 24].every((dx) => svg.contains(document.elementFromPoint(x + dx, y))))
        return { x, y }
    }
    throw new Error('No exposed map surface')
  })
}

async function touch(page: Page, pinch: boolean) {
  const { x, y } = await mapPoint(page)
  const session = await page.context().newCDPSession(page)
  for (let i = 0; i <= 8; i++) {
    const r = 24 + i * 3
    await session.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: pinch
        ? [
            { id: 1, x: x - r, y },
            { id: 2, x: x + r, y },
          ]
        : [{ id: 1, x: x + i * 5, y: y + i * 5 }],
    })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

for (const action of [
  'arrow',
  'keyboard zoom',
  'tab away',
  'zoom button',
  'drag',
  'held drag',
  'large pan',
  'touch pan',
  'pinch',
  'switch to list',
  'select while loading',
]) {
  test.describe(action, () => {
    if (action === 'pinch' || action === 'touch pan') test.use(phone)
    test('keeps the first gesture when MapLibre takes over', async ({ page }) => {
      const gate = Promise.withResolvers<void>()
      const downloads: string[] = []
      const svg = page.getByRole('application')
      const canvas = page.locator('canvas.maplibregl-canvas')
      const anchors = page.locator('g[data-neighborhood] circle')
      // Selection changes drawing order. Track the same geographic point across each pair.
      const position = (id: string) =>
        page
          .locator(`g[data-neighborhood="${id}"] circle`)
          .evaluate((n) => ({ x: Number(n.getAttribute('cx')), y: Number(n.getAttribute('cy')) }))
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await page.route(engine, async (route) => {
        const url = route.request().url()
        downloads.push(url)
        if (url.endsWith('.js')) await gate.promise
        await route.continue()
      })
      try {
        await page.goto(origin)
        await expect(anchors).toHaveCount(14)
        await page.evaluate(() => document.fonts.ready)
        const start = await position('dorchester')
        const initial = await svg.getAttribute('viewBox')
        expect(downloads).toEqual([])
        if (action === 'arrow' || action === 'keyboard zoom' || action === 'tab away') {
          await svg.press(action === 'arrow' ? 'ArrowRight' : '=')
          if (action === 'tab away') await page.keyboard.press('Tab')
        } else if (action === 'pinch' || action === 'touch pan') {
          await touch(page, action === 'pinch')
        } else if (action.includes('drag') || action === 'large pan') {
          const { x, y } = await mapPoint(page)
          await page.mouse.move(x, y)
          await page.mouse.down()
          await page.mouse.move(x + 26, y + (action === 'large pan' ? 107 : 10), { steps: 6 })
          if (action !== 'held drag') await page.mouse.up()
        } else {
          await button('Zoom in').click()
          if (action === 'select while loading')
            await page.getByRole('combobox').selectOption('hyde-park')
        }
        await expect(svg).not.toHaveAttribute('viewBox', initial ?? '')
        await expect.poll(() => downloads.filter((u) => u.endsWith('.js')).length).toBe(1)
        await expect(canvas).toHaveCount(0)
        const marker = action === 'select while loading' ? 'hyde-park' : 'dorchester'
        const before = await position(marker)
        const focused = await page.evaluateHandle(() => document.activeElement)
        if (action === 'switch to list') await button('List').click()
        gate.resolve()
        await canvas.waitFor({ state: 'attached' })
        if (action === 'held drag') {
          await expect(svg).toBeVisible()
          await page.mouse.up()
        }
        if (action === 'switch to list') await button('Map').click()
        await expect(svg).toHaveCount(0, { timeout: 12000 })
        await expect(canvas).toBeVisible()
        await expect
          .poll(async () => {
            const after = await position(marker)
            return Math.hypot(after.x - before.x, after.y - before.y)
          })
          .toBeLessThan(2)
        if (action === 'arrow' || action === 'keyboard zoom') await expect(canvas).toBeFocused()
        if (action === 'tab away' || action === 'zoom button')
          expect(await focused.evaluate((n) => document.activeElement === n)).toBe(true)
        if (action === 'pinch') expect(await anchors.count()).toBeLessThan(14)
        if (action === 'select while loading')
          await expect(page.getByRole('button', { name: /^Hyde Park,/ })).toBeVisible()
        await button('Fit all of Boston').click()
        await expect(anchors).toHaveCount(14)
        await expect
          .poll(async () => {
            const back = await position('dorchester')
            return Math.hypot(back.x - start.x, back.y - start.y)
          })
          .toBeLessThan(2)
        expect(downloads.map((url) => url.split('.').pop()).sort()).toEqual(['css', 'js'])
      } finally {
        gate.resolve()
      }
    })
  })
}
