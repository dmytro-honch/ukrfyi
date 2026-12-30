import { expect, test, type Page } from '@playwright/test'

const EARLY_MODERN = '**/data/*/eras/early-modern.json'
const BASE_MAP = 'https://tiles.openfreemap.org/**'
const PEREKOP: [number, number] = [33.7, 46.1]

/** Waits until the map has drawn everything it can. */
async function drawn(page: Page, view?: { center: [number, number]; zoom: number }) {
  await page.waitForFunction(() => window.map?.isStyleLoaded() !== undefined)
  await page.evaluate(
    (target) =>
      new Promise<void>((resolve) => {
        if (target) window.map!.jumpTo(target)
        window.map!.once('idle', () => resolve())
        window.map!.triggerRepaint()
      }),
    view,
  )
}

/** The rendered points: event ID to colour. */
const points = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      window
        .map!.queryRenderedFeatures({ layers: ['event-points'] })
        .map(({ properties }) => [properties.id as string, properties.color as string]),
    ),
  )

/** The texts of the labels that are on the screen. */
const labels = (page: Page, layer: 'cities' | 'countries') =>
  page.evaluate(
    (id) =>
      window.map!.queryRenderedFeatures({ layers: [id] }).map(({ layer: { layout } }) => {
        const text = (layout as Record<string, unknown>)['text-field']
        return String(text)
      }),
    layer,
  )

const EVENTS_1650 = {
  'test-science': '#0084ff',
  'test-culture': '#cc00ff',
  'test-military': '#ff1e00',
  'test-social': '#00ff08',
  'test-economy': '#ffbf00',
  'test-people': '#ffffff',
  'test-state': '#00d5c8',
  'test-context': '#9aa4b2',
  'test-two-types': '#ffbf00',
}

test('the root address opens in Ukrainian at the default date', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL('/uk/?date=1650')
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page.getByText('Тестові дані')).toBeVisible()
  await expect.poll(() => points(page)).toEqual(EVENTS_1650)
})

test('each date shows its own events', async ({ page }) => {
  await page.goto('/en/?date=1650')
  await expect.poll(() => points(page)).toEqual(EVENTS_1650)
  await page.goto('/en/?date=1700')
  await expect
    .poll(() => points(page))
    .toEqual({ 'test-later': '#cc00ff', 'test-later-open': '#0084ff' })
})

test('the base map shows country borders, 27 units and cities under the events', async ({
  page,
}) => {
  await page.goto('/uk/')
  await drawn(page)
  const map = await page.evaluate(() => {
    const count = (layer: string) => window.map!.queryRenderedFeatures({ layers: [layer] }).length
    const units = window.map!.queryRenderedFeatures({ layers: ['unit-borders'] })
    return {
      countries: count('country-borders'),
      cities: count('cities'),
      units: new Set(units.map(({ properties }) => properties.iso)).size,
      topLayer: window.map!.getStyle().layers.at(-1)!.id,
    }
  })
  expect(map.countries).toBeGreaterThan(0)
  expect(map.cities).toBeGreaterThan(5)
  expect(map.units).toBe(27)
  expect(map.topLayer).toBe('event-points')
})

test('Crimea is part of Ukraine at every zoom', async ({ page }) => {
  await page.goto('/uk/')
  for (const zoom of [3, 4, 5, 6, 7, 8, 9, 10]) {
    await drawn(page, { center: PEREKOP, zoom })
    const found = await page.evaluate(
      ({ perekop }) => {
        const map = window.map!
        const at = (lngLat: [number, number], layer: string) =>
          map
            .queryRenderedFeatures(map.project(lngLat), { layers: [layer] })
            .map(({ properties }) => properties.iso as string)
        // From Perekop to the Syvash: everything around the line between Crimea and Kherson oblast.
        const [west, north] = [33.55, 46.25]
        const [east, south] = [34.3, 45.95]
        const { x: left, y: top } = map.project([west, north])
        const { x: right, y: bottom } = map.project([east, south])
        const around = (layer: string) =>
          map.queryRenderedFeatures(
            [
              [left, top],
              [right, bottom],
            ],
            { layers: [layer] },
          )
        return {
          crimea: at([perekop[0], 46.05], 'ukraine'),
          mainland: at([33.6, 46.25], 'ukraine'),
          unitBorders: [...new Set(around('unit-borders').map((f) => f.properties.iso as string))],
          countryBorders: around('country-borders').length,
        }
      },
      { perekop: PEREKOP },
    )
    expect(found, `zoom ${zoom}`).toMatchObject({
      crimea: ['UA-43'],
      mainland: ['UA-65'],
      countryBorders: 0,
    })
    expect(found.unitBorders, `zoom ${zoom}`).toEqual(expect.arrayContaining(['UA-43', 'UA-65']))
  }
})

for (const { language, title, notice, country, crimea } of [
  {
    language: 'uk',
    title: 'Хронологічна карта України',
    notice: 'Тестові дані: усі події вигадані',
    country: 'Україна',
    crimea: ['Сімферополь', 'Севастополь', 'Керч', 'Євпаторія'],
  },
  {
    language: 'en',
    title: 'Chronological Map of Ukraine',
    notice: 'Test data: all events are made up',
    country: 'Ukraine',
    crimea: ['Simferopol', 'Sevastopol', 'Kerch', 'Yevpatoriia'],
  },
  {
    language: 'pl',
    title: 'Chronologiczna mapa Ukrainy',
    notice: 'Dane testowe: wszystkie wydarzenia są zmyślone',
    country: 'Ukraina',
    crimea: ['Symferopol', 'Sewastopol', 'Kercz', 'Eupatoria'],
  },
]) {
  test(`everything is in the language of the address: ${language}`, async ({ page, request }) => {
    const html = await (await request.get(`/${language}/`)).text()
    expect(html).toContain(`<html lang="${language}">`)
    expect(html).toContain('<meta name="robots" content="noindex">')

    await page.goto(`/${language}/`)
    await expect(page).toHaveTitle(title)
    await expect(page.getByText(notice)).toBeVisible()

    await drawn(page)
    expect(await labels(page, 'countries')).toContain(country)
    await drawn(page, { center: [34.7, 45.2], zoom: 7 })
    const names = await labels(page, 'cities')
    expect(names).toEqual(expect.arrayContaining(crimea))
    for (const russian of ['Симферополь', 'Керчь', 'Евпатория']) expect(names).not.toContain(russian)
  })
}

test('robots.txt does not block the pages', async ({ request }) => {
  const response = await request.get('/robots.txt')
  if (response.ok()) expect(await response.text()).not.toMatch(/^Disallow: *\S/m)
  else expect(response.status()).toBe(404)
})

test('without the base map the events and Ukraine stay', async ({ page }) => {
  await page.route(BASE_MAP, (route) => route.abort())
  await page.goto('/uk/?date=1650')
  await expect.poll(() => points(page)).toEqual(EVENTS_1650)
  await drawn(page)
  const layers = await page.evaluate(() =>
    [...new Set(window.map!.queryRenderedFeatures().map(({ layer }) => layer.id))].sort(),
  )
  expect(layers).toEqual(['event-points', 'ukraine', 'unit-borders'])
})

test('the era file can be requested again after a failure', async ({ page }) => {
  await page.route(EARLY_MODERN, (route) => route.abort())
  await page.goto('/en/?date=1650')
  await expect(page.getByRole('alert')).toContainText('The events did not load.')
  expect(await points(page)).toEqual({})

  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toBeVisible()

  await page.unroute(EARLY_MODERN)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect.poll(() => points(page)).toEqual(EVENTS_1650)
  await expect(page.getByRole('alert')).toBeHidden()
})

for (const [width, height] of [
  [360, 740],
  [390, 844],
  [1440, 800],
] as const) {
  test(`the map fills a ${width}px wide screen with all of Ukraine and the credits`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/uk/')
    await drawn(page)
    expect(await page.locator('.map canvas').boundingBox()).toEqual({ x: 0, y: 0, width, height })
    const size = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement
      const bounds = window.map!.getBounds()
      return {
        scrollWidth,
        scrollHeight,
        ukraine: bounds.contains([22.14, 44.39]) && bounds.contains([40.22, 52.37]),
      }
    })
    expect(size).toEqual({ scrollWidth: width, scrollHeight: height, ukraine: true })
    for (const name of ['geoBoundaries', '© OpenStreetMap']) {
      await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 })
    }
  })
}
