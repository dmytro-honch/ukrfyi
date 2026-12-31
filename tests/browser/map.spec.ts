import { expect, test, type Page } from '@playwright/test'

const EARLY_MODERN = '**/data/*/eras/early-modern.json'
const BASE_MAP = 'https://tiles.openfreemap.org/**'
const PEREKOP: [number, number] = [33.7, 46.1]
/** Every zoom of the map. In CI the map draws without a graphics card, so one test cannot visit them all in time. */
const ZOOMS = [
  [3, 4, 5, 6],
  [7, 8, 9, 10],
]
const SMALL_SCREEN = { width: 640, height: 480 }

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

/** The rendered areas: event ID to colour. */
const areas = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      window
        .map!.queryRenderedFeatures({ layers: ['event-areas'] })
        .map(({ properties }) => [properties.id as string, properties.color as string]),
    ),
  )

/** The IDs of the events whose area is at a place. */
const areasAt = (page: Page, place: [number, number]) =>
  page.evaluate((lngLat) => {
    const features = window.map!.queryRenderedFeatures(window.map!.project(lngLat), {
      layers: ['event-areas'],
    })
    return [...new Set(features.map(({ properties }) => properties.id as string))].sort()
  }, place)

async function hover(page: Page, place: [number, number]) {
  const { x, y } = await page.evaluate((lngLat) => {
    const { x, y } = window.map!.project(lngLat)
    return { x, y }
  }, place)
  await page.mouse.move(x, y)
}

/** The texts of the labels that are on the screen. */
const labels = (page: Page, layer: 'cities' | 'countries' | 'state-names') =>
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
  'test-softness-0': '#0084ff',
  'test-softness-1': '#cc00ff',
  'test-softness-2': '#ff1e00',
  'test-softness-3': '#00ff08',
  'test-softness-4': '#ffbf00',
  'test-large-area': '#00ff08',
  'test-small-area': '#ffffff',
  'test-inside-state': '#cc00ff',
  'test-two-territories': '#ffbf00',
}

const AREAS_1650 = {
  'test-state': '#7b252b',
  'test-context': '#c0af4d',
  'test-softness-0': '#bcebd1',
  'test-softness-1': '#bcebd1',
  'test-softness-2': '#bcebd1',
  'test-softness-3': '#bcebd1',
  'test-softness-4': '#bcebd1',
  'test-large-area': '#a0600b',
  'test-small-area': '#bcebd1',
  'test-inside-state': '#5d57a4',
  'test-two-territories': '#7fa3c2',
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
    .toEqual({
      'test-later': '#cc00ff',
      'test-later-open': '#0084ff',
      'test-state': '#00d5c8',
      'test-context': '#9aa4b2',
    })
})

test('areas show in the colour of their author, under the points', async ({ page }) => {
  await page.goto('/uk/?date=1650')
  await drawn(page)
  expect(await areas(page)).toEqual(AREAS_1650)
  const layers = await page.evaluate(() => window.map!.getStyle().layers.map(({ id }) => id))
  expect(layers.indexOf('event-areas')).toBeLessThan(layers.indexOf('event-points'))
  expect(layers.indexOf('event-area-borders')).toBeLessThan(layers.indexOf('event-points'))

  const borders = await page.evaluate(() =>
    window
      .map!.queryRenderedFeatures({ layers: ['event-area-borders'] })
      .map(({ properties }) => properties.id as string),
  )
  expect([...new Set(borders)].sort()).toEqual(['test-softness-0', 'test-state'])
})

test('an area has one even colour inside its edge, also zoomed out', async ({ page }) => {
  await page.route(BASE_MAP, (route) => route.abort())
  await page.goto('/uk/?date=1650')
  await expect.poll(() => areas(page)).toEqual(AREAS_1650)
  // Blue over the plain colour of Ukraine: #7fa3c2 at 55% on #65728a.
  const expected = [115, 141, 169]
  for (const zoom of [3.5, 4.5, 5.5, 6.5]) {
    await drawn(page, { center: [38, 49.4], zoom })
    const colors = await page.evaluate(
      (places) =>
        new Promise<number[][]>((resolve) => {
          const map = window.map!
          map.once('render', () => {
            const source = map.getCanvas()
            const copy = new OffscreenCanvas(source.width, source.height).getContext('2d')!
            copy.drawImage(source, 0, 0)
            resolve(
              places.map((place) => {
                const { x, y } = map.project(place)
                return [...copy.getImageData(Math.floor(x), Math.floor(y), 1, 1).data].slice(0, 3)
              }),
            )
          })
          map.triggerRepaint()
        }),
      [
        [37.55, 49.4],
        [38.45, 49.4],
        [38.5, 49.35],
      ] as [number, number][],
    )
    for (const color of colors) {
      color.forEach((value, channel) =>
        expect(Math.abs(value - expected[channel]!), `zoom ${zoom}: ${color}`).toBeLessThan(4),
      )
    }
  }
})

test('an event shows all its separate territories', async ({ page }) => {
  await page.goto('/uk/?date=1650')
  await drawn(page)
  expect(await areasAt(page, [38, 49.6])).toEqual(['test-two-territories'])
  expect(await areasAt(page, [39, 48.25])).toEqual(['test-two-territories'])
  expect(await areasAt(page, [38.65, 48.8])).toEqual([])
})

test('the territories of states follow the date and keep their colour', async ({ page }) => {
  // Each place is inside a state at one of the two dates only.
  const onlyEarly = { state: [30.9, 48], context: [36.5, 47.6] } as const
  const onlyLate = { state: [33, 50], context: [36.2, 49.2] } as const
  const found = async () => ({
    early: [await areasAt(page, [...onlyEarly.state]), await areasAt(page, [...onlyEarly.context])],
    late: [await areasAt(page, [...onlyLate.state]), await areasAt(page, [...onlyLate.context])],
  })
  const both = [['test-state'], ['test-context']]

  await page.goto('/uk/?date=1650')
  await drawn(page)
  expect(await found()).toEqual({ early: both, late: [[], []] })

  await page.goto('/uk/?date=1700')
  await drawn(page)
  expect(await found()).toEqual({ early: [[], []], late: both })
  expect(await areas(page)).toEqual({ 'test-state': '#7b252b', 'test-context': '#c0af4d' })
})

for (const zooms of ZOOMS) {
  test(`the names of states show at zoom ${zooms.join(', ')}, also next to a city`, async ({ page }) => {
    await page.setViewportSize(SMALL_SCREEN)
    await page.goto('/uk/?date=1650')
    // Next to Dnipro.
    for (const zoom of zooms) {
      await drawn(page, { center: [35, 48.4], zoom })
      expect(await labels(page, 'state-names'), `zoom ${zoom}`).toContain(
        'Тестова подія: сусідня держава',
      )
    }
  })
}

test('the mouse shows the name of the event under it', async ({ page }) => {
  await page.goto('/en/?date=1650')
  await drawn(page)
  const name = page.locator('.event-name')

  for (const [what, place, title] of [
    ['a point', [29, 50], 'Test event: culture'],
    ['an area', [25.2, 47.4], 'Test event: large area'],
    ['a small area inside a larger one', [27.45, 48.4], 'Test event: small area'],
    ['a point on an area of another event', [26, 48], 'Test event: economy'],
    ['an area inside a state', [33.3, 47.7], 'Test event: area inside a state'],
  ] as const) {
    await hover(page, [...place])
    await expect(name, what).toHaveText(title)
  }
  expect(await labels(page, 'state-names')).toContain('Test event: state')

  // A state shows its name all the time, so the mouse adds nothing.
  await hover(page, [31, 47.5])
  await expect(name).toBeHidden()

  await hover(page, [29, 50])
  await expect(name).toBeVisible()
  await hover(page, [30, 46.8])
  await expect(name).toBeHidden()

  await hover(page, [29, 50])
  await expect(name).toBeVisible()
  await page.evaluate(() => window.map!.jumpTo({ center: [33, 44] }))
  await expect(name, 'the map moved under the mouse').toBeHidden()
})

test('the base map shows country borders, 27 units and cities', async ({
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
    }
  })
  expect(map.countries).toBeGreaterThan(0)
  expect(map.cities).toBeGreaterThan(5)
  expect(map.units).toBe(27)
})

for (const zooms of ZOOMS) {
  test(`Crimea is part of Ukraine at zoom ${zooms.join(', ')}`, async ({ page }) => {
    await page.setViewportSize(SMALL_SCREEN)
    await page.goto('/uk/')
    for (const zoom of zooms) {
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
}

for (const { language, title, states, notice, country, crimea } of [
  {
    language: 'uk',
    title: 'Хронологічна карта України',
    states: ['Тестова подія: держава', 'Тестова подія: сусідня держава'],
    notice: 'Тестові дані: усі події вигадані',
    country: 'Україна',
    crimea: ['Сімферополь', 'Севастополь', 'Керч', 'Євпаторія'],
  },
  {
    language: 'en',
    title: 'Chronological Map of Ukraine',
    states: ['Test event: neighbouring state', 'Test event: state'],
    notice: 'Test data: all events are made up',
    country: 'Ukraine',
    crimea: ['Simferopol', 'Sevastopol', 'Kerch', 'Yevpatoriia'],
  },
  {
    language: 'pl',
    title: 'Chronologiczna mapa Ukrainy',
    states: ['Wydarzenie testowe: państwo', 'Wydarzenie testowe: państwo sąsiednie'],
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
    expect((await labels(page, 'state-names')).sort()).toEqual(states)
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
  expect(layers).toEqual([
    'event-area-borders',
    'event-areas',
    'event-points',
    'state-names',
    'ukraine',
    'unit-borders',
  ])
  expect(await areas(page)).toEqual(AREAS_1650)
  expect((await labels(page, 'state-names')).sort()).toEqual([
    'Тестова подія: держава',
    'Тестова подія: сусідня держава',
  ])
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
