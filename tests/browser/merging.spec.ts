import { expect, test, type Page } from '@playwright/test'
import { drawn, eventIds, labels, merged, placeOnScreen, points } from './map-page.ts'

const WIDE = { width: 1440, height: 800 }
const PHONE = { width: 360, height: 740 }

const CLUSTER = [
  'test-merge-state',
  'test-merge-context',
  'test-merge-first',
  'test-merge-second',
  'test-merge-third',
]
/** The average place of the events of the cluster. */
const CLUSTER_AT: [number, number] = [30.06, 49.06]
const PAIR = ['test-pair-economy', 'test-pair-people']
const PAIR_AT: [number, number] = [35.15, 50]

const zoomOf = (page: Page) => page.evaluate(() => window.map!.getZoom())

async function click(page: Page, place: [number, number]) {
  const { x, y } = await placeOnScreen(page, place)
  await page.mouse.click(x, y)
}

const iconWith = async (page: Page, id: string) =>
  (await merged(page)).find(({ ids }) => ids.includes(id))

const highlighted = (page: Page) =>
  page.evaluate(() =>
    [
      ...new Set(
        window
          .map!.queryRenderedFeatures({ layers: ['event-highlight'] })
          .map(({ properties }) => properties.id as string),
      ),
    ].sort(),
  )

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE })

  test('each point has the icon of its type, and a neighbouring state is a plain dot', async ({
    page,
  }) => {
    await page.goto('/uk/?date=1650')
    await expect.poll(() => eventIds(page)).toHaveLength(21)
    const images = await page.evaluate(() =>
      Object.fromEntries(
        window
          .map!.queryRenderedFeatures({ layers: ['event-points'] })
          .map(({ properties }) => [properties.id as string, properties.image as string]),
      ),
    )
    expect(images).toMatchObject({
      'test-science': 'point science',
      'test-culture': 'point culture',
      'test-military': 'point military',
      'test-social': 'point social',
      'test-economy': 'point economy',
      'test-people': 'point people',
      'test-state': 'point state',
      'test-context': 'point context',
      'test-two-types': 'point economy',
    })
    // The pictures are really there and differ.
    const pictures = await page.evaluate(
      (names) =>
        names.map((name) => window.map!.getImage(name)!.data.data.reduce((a, b) => a + b, 0)),
      [...new Set(Object.values(images))],
    )
    expect(new Set(pictures).size).toBe(8)
  })

  test('overlapping events share an icon and separate when the map zooms in', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await expect
      .poll(() => iconWith(page, 'test-pair-people'))
      .toEqual({ ids: PAIR, image: 'merged economy people 2' })
    const sharing: boolean[] = []
    const zooms = [3, 4.5, 6.5, 7.5, 9, 10, 8, 6.5, 4.5, 3]
    for (const zoom of zooms) {
      await drawn(page, { center: PAIR_AT, zoom })
      await expect.poll(() => eventIds(page)).toEqual(expect.arrayContaining(PAIR))
      sharing.push((await iconWith(page, 'test-pair-people')) !== undefined)
    }
    expect(sharing).toEqual([true, true, false, false, false, false, false, false, true, true])
  })

  test('a merged icon shows three types, the number and the names in order', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await expect
      .poll(() => iconWith(page, 'test-merge-state'))
      .toEqual({ ids: CLUSTER, image: 'merged state context military 5' })
    const names = await labels(page, 'state-names')
    for (const name of ['об’єднана держава', 'об’єднаний сусід', 'перша']) {
      expect(names).toContain(`Тестова подія: ${name}`)
    }
    expect(names).not.toContain('Тестова подія: друга')

    // The areas of merged events stay.
    const areas = await page.evaluate(() =>
      window
        .map!.queryRenderedFeatures({ layers: ['event-areas'] })
        .map(({ properties }) => properties.id as string),
    )
    expect(areas).toEqual(expect.arrayContaining(['test-merge-state', 'test-merge-context']))
  })

  test('states whose names overlap share an icon although their points are apart', async ({
    page,
  }) => {
    await page.goto('/uk/?date=1720')
    await expect
      .poll(async () => (await iconWith(page, 'test-long-name-a'))?.ids)
      .toEqual(['test-long-name-b', 'test-long-name-a', 'test-long-name-event'])
    const [a, b] = [await placeOnScreen(page, [25, 50.6]), await placeOnScreen(page, [25.1, 50.1])]
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(36)
  })

  test('a click on a merged icon zooms in until its events stand apart', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await expect.poll(() => iconWith(page, 'test-merge-state')).toBeDefined()
    const before = await zoomOf(page)
    await click(page, CLUSTER_AT)
    await expect.poll(() => zoomOf(page)).toBeGreaterThan(before + 1)
    await expect.poll(async () => Object.keys(await points(page)).sort()).toEqual(CLUSTER.toSorted())
    await expect(page.getByRole('article')).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1720')
  })

  test('the mouse over a point highlights the area of its event', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await expect.poll(() => eventIds(page)).toHaveLength(21)
    await drawn(page)
    const move = async (place: [number, number]) => {
      const { x, y } = await placeOnScreen(page, place)
      await page.mouse.move(x, y)
    }
    await move([27.5, 47.4])
    await expect.poll(() => highlighted(page)).toEqual(['test-large-area'])
    // On the area, away from the point.
    await move([25.2, 47.4])
    await expect.poll(() => highlighted(page)).toEqual([])
    await move([29, 50])
    await page.waitForTimeout(200)
    expect(await highlighted(page)).toEqual([])
  })

  test('the selected event stays apart from a neighbouring state', async ({ page }) => {
    const context = 'Тестова подія: об’єднаний сусід'
    await page.goto('/uk/events/test-merge-first/?date=1720')
    await expect.poll(async () => Object.keys(await points(page)).sort()).toEqual([
      'test-merge-context',
      'test-merge-first',
    ])
    expect(await merged(page)).toEqual([])
    expect(await labels(page, 'state-names')).toContain('Тестова подія: перша')

    await drawn(page)
    await click(page, [30.2, 48.85])
    await expect(page).toHaveURL('/uk/?date=1720')
    await expect.poll(async () => (await iconWith(page, 'test-merge-first'))?.ids).toEqual(CLUSTER)
    expect(await labels(page, 'state-names')).toContain(context)
  })

  test('a click near the edge of the selected point does not go to the dot beside it', async ({
    page,
  }) => {
    await page.goto('/uk/events/test-merge-first/?date=1720')
    await expect.poll(() => eventIds(page)).toEqual(['test-merge-context', 'test-merge-first'])
    await drawn(page)
    const point = await placeOnScreen(page, [30.2, 48.85])
    const dot = await placeOnScreen(page, [30.4, 49.1])
    const apart = Math.hypot(dot.x - point.x, dot.y - point.y)
    // 14 pixels from the middle of the point is still inside it, and outside the dot.
    expect(apart).toBeGreaterThan(14 + 8)
    expect(apart).toBeLessThan(28)
    const share = 14 / apart
    await page.mouse.click(
      point.x + (dot.x - point.x) * share,
      point.y + (dot.y - point.y) * share,
    )
    await expect(page).toHaveURL('/uk/?date=1720', { timeout: 3000 })
  })

  test('names are measured again when their font arrives late', async ({ page }) => {
    const nameLines = () =>
      page.evaluate(() =>
        window
          .map!.queryRenderedFeatures({ layers: ['state-names'] })
          .map(({ properties }) => properties.name as string)
          .sort(),
      )
    await page.goto('/uk/?date=1720')
    await expect.poll(() => iconWith(page, 'test-merge-state')).toBeDefined()
    const expected = await nameLines()

    await page.route('**/*.woff2', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5000))
      await route.continue()
    })
    await page.goto('/uk/?date=1720')
    await expect.poll(() => iconWith(page, 'test-merge-state')).toBeDefined()
    await expect.poll(nameLines, { timeout: 10_000 }).toEqual(expected)
    const image = (await iconWith(page, 'test-merge-state'))!.image
    expect(image).toBe('merged state context military 5')
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  test('a merged icon shows two types, and a tap zooms in', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await drawn(page, { center: CLUSTER_AT, zoom: 5.5 })
    await expect
      .poll(() => iconWith(page, 'test-merge-state'))
      .toEqual({ ids: CLUSTER, image: 'merged state context 5' })
    const { x, y } = await placeOnScreen(page, CLUSTER_AT)
    await page.touchscreen.tap(x, y)
    await expect.poll(() => zoomOf(page)).toBeGreaterThan(6)
    await expect.poll(async () => (await eventIds(page)).length).toBeGreaterThan(1)
    await expect
      .poll(async () => (await iconWith(page, 'test-merge-state'))?.ids ?? [])
      .not.toEqual(CLUSTER)
  })
})
