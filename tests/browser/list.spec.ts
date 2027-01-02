import { expect, test, type Page } from '@playwright/test'
import { drawn, eventIds, merged, placeOnScreen, points, showMore } from './map-page.ts'

const WIDE = { width: 1440, height: 800 }
const PHONE = { width: 360, height: 740 }

/** Six events within 10 km of each other. */
const TOWN = [
  'test-place-context',
  'test-place-neighbour',
  'test-place-first',
  'test-place-second',
  'test-place-third',
  'test-place-fourth',
]
/** The average place of the events of the town. */
const TOWN_AT: [number, number] = [30.027, 49.51]
/** An event far from the town. */
const AWAY: [number, number] = [33, 49]
const EMPTY: [number, number] = [30, 51.5]
/** Five events more than 10 km apart, at another date. */
const APART = [
  'test-merge-state',
  'test-merge-context',
  'test-merge-first',
  'test-merge-second',
  'test-merge-third',
]
const APART_AT: [number, number] = [30.06, 49.06]

const list = (page: Page) => page.getByRole('region', { name: /поді|event|wydarze/ })
const rows = (page: Page) => list(page).getByRole('listitem')
const closeButton = (page: Page) => list(page).getByRole('button', { name: 'Закрити список' })
const article = (page: Page) => page.getByRole('article')
const heading = (page: Page) => article(page).getByRole('heading', { level: 2 })

async function openTown(page: Page, path = '/uk/?date=1730', ids = TOWN) {
  await page.goto(path)
  // At first the events of the whole country are partly merged on a phone.
  if (page.viewportSize()!.width < 768) await drawn(page, { center: [31, 49.5], zoom: 5.5 })
  await expect.poll(async () => (await merged(page)).map((icon) => icon.ids)).toContainEqual(ids)
  await drawn(page)
}
async function move(page: Page, place: [number, number]) {
  const { x, y } = await placeOnScreen(page, place)
  await page.mouse.move(x, y)
}
async function click(page: Page, place: [number, number]) {
  const { x, y } = await placeOnScreen(page, place)
  await page.mouse.click(x, y)
}
/** Moves the map until the town is at a place of the screen. */
async function putTown(page: Page, x: number, y: number) {
  await page.evaluate(
    ({ place, x, y }) => {
      const from = window.map!.project(place)
      window.map!.panBy([from.x - x, from.y - y], { animate: false })
    },
    { place: TOWN_AT, x, y },
  )
  await drawn(page)
}
/** Longer than the list waits for the mouse. */
const waitForMouse = (page: Page) => page.waitForTimeout(500)

/** Goes to another address inside the app, as the browser's buttons do. */
const goInside = (page: Page, path: string) =>
  page.evaluate((address) => {
    window.history.pushState(null, '', address)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE })

  test('the list shows while the mouse is over the icon or the list', async ({ page }) => {
    await openTown(page)
    await move(page, TOWN_AT)
    await expect(list(page)).toBeVisible()
    await expect(closeButton(page)).toHaveCount(0)
    await rows(page).nth(1).hover()
    await waitForMouse(page)
    await expect(rows(page)).toHaveCount(6)
    // A map-only row does nothing, and the list stays.
    await rows(page).nth(1).click()
    await waitForMouse(page)
    await expect(list(page)).toBeVisible()
    await move(page, EMPTY)
    await expect(list(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1730')
  })

  test('a click keeps the list open after the mouse leaves', async ({ page }) => {
    await openTown(page)
    const zoom = await page.evaluate(() => window.map!.getZoom())
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await move(page, EMPTY)
    await waitForMouse(page)
    await expect(list(page)).toBeVisible()
    expect(await page.evaluate(() => window.map!.getZoom())).toBe(zoom)
    await expect(page).toHaveURL('/uk/?date=1730')
  })

  for (const [way, close] of [
    ['✕', (page: Page) => closeButton(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['a click on the empty map', (page: Page) => click(page, EMPTY)],
    ['a click on the icon', (page: Page) => click(page, TOWN_AT)],
  ] as const) {
    test(`${way} closes the list`, async ({ page }) => {
      await openTown(page)
      await click(page, TOWN_AT)
      await expect(closeButton(page)).toBeVisible()
      await close(page)
      await expect(list(page)).toHaveCount(0)
      // The mouse can still be over the icon.
      await waitForMouse(page)
      await drawn(page)
      await expect(list(page)).toHaveCount(0)
      await expect(article(page)).toHaveCount(0)
      await move(page, EMPTY)
      await waitForMouse(page)
      await move(page, TOWN_AT)
      await expect(list(page)).toBeVisible()
    })
  }

  test('a click on another event closes the list and opens its article', async ({ page }) => {
    await openTown(page)
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await click(page, AWAY)
    await expect(heading(page)).toHaveText('Тестова подія: без кінця')
    await expect(list(page)).toHaveCount(0)
  })

  test('Esc closes the list first, then the article', async ({ page }) => {
    const neighbours = TOWN.slice(0, 2)
    await openTown(page, '/uk/events/test-later-open/?date=1730', neighbours)
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await expect(heading(page)).toBeVisible()
    // A click on a neighbouring state changes nothing.
    await rows(page).first().click()
    await expect(rows(page)).toHaveCount(2)
    await expect(page).toHaveURL('/uk/events/test-later-open/?date=1730')

    await page.keyboard.down('Escape')
    await page.keyboard.down('Escape')
    await page.keyboard.up('Escape')
    await expect(list(page)).toHaveCount(0)
    await expect(heading(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(article(page)).toHaveCount(0)
  })

  test('a click in the article closes the list and leaves the article', async ({ page }) => {
    await openTown(page, '/uk/events/test-later-open/?date=1730', TOWN.slice(0, 2))
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await heading(page).click()
    await expect(list(page)).toHaveCount(0)
    await expect(heading(page)).toBeVisible()
  })

  test('the list closes when its icon is gone', async ({ page }) => {
    await openTown(page)
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await drawn(page, { center: TOWN_AT, zoom: 7 })
    await expect(list(page)).toBeVisible()
    await drawn(page, { center: TOWN_AT, zoom: 10 })
    await expect(list(page)).toHaveCount(0)

    await openTown(page)
    await move(page, TOWN_AT)
    await expect(list(page)).toBeVisible()
    // The mouse stays over the list, so only the new events of the map can close it.
    await rows(page).first().hover()
    await goInside(page, '/uk/events/test-culture/?date=1650')
    await expect(heading(page)).toHaveText('Тестова подія: культура')
    await expect(list(page)).toHaveCount(0)
  })

  test('picking an event closes the list and opens its article', async ({ page }) => {
    for (const [name, id] of [
      ['два типи в місті', 'test-place-first'],
      ['та сама точка', 'test-place-second'],
    ] as const) {
      await openTown(page)
      await click(page, TOWN_AT)
      await list(page).getByRole('button', { name }).click()
      await expect(list(page)).toHaveCount(0)
      await expect(heading(page)).toHaveText(`Тестова подія: ${name}`)
      await expect(page).toHaveURL(`/uk/events/${id}/?date=1730`)
      await expect.poll(async () => Object.keys(await points(page))).toContain(id)
    }
  })

  test('the rows show types, names and dates in the order of the icon', async ({ page }) => {
    await openTown(page)
    await click(page, TOWN_AT)
    const content = await rows(page).evaluateAll((items) =>
      items.map((item) => [
        [...item.querySelectorAll('[data-type]')].map((type) => type.getAttribute('data-type')).join(),
        item.querySelector('.name > span')!.textContent,
        item.querySelector('small')!.textContent,
      ]),
    )
    expect(content).toEqual([
      ['context', 'Тестова подія: сусід в одному місці', '1730 – 1739'],
      ['context', 'Тестова подія: другий сусід', '1730 – 1739'],
      ['economy,military', 'Тестова подія: два типи в місті', '1730 – 1735'],
      ['culture', 'Тестова подія: та сама точка', '1731'],
      ['social', 'Тестова подія: досі триває', '1732 – дотепер'],
      ['people', 'Тестова подія: приблизний початок', 'бл. 1733 – 1738'],
    ])
    const colors = await rows(page).evaluateAll((items) =>
      items.map((item) => getComputedStyle(item.querySelector('.row')!).color),
    )
    expect(colors.slice(0, 3)).toEqual(['rgb(136, 136, 136)', 'rgb(136, 136, 136)', 'rgb(255, 255, 255)'])
    await expect(rows(page).first().getByRole('button')).toHaveCount(0)
  })

  test('"show N more" opens the full list of events that are far apart', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await expect.poll(() => showMore(page)).toMatchObject([{ ids: APART, text: 'показати ще 2' }])
    await drawn(page)
    const [more] = await showMore(page)
    const zoom = await page.evaluate(() => window.map!.getZoom())
    const { x, y } = await placeOnScreen(page, APART_AT)
    await page.mouse.click(x, y + more!.down)
    await expect(rows(page)).toHaveCount(5)
    await expect(list(page).getByRole('heading')).toHaveText('5 подій')
    await expect(closeButton(page)).toBeVisible()
    expect(await page.evaluate(() => window.map!.getZoom())).toBe(zoom)

    // A click on the icon itself still zooms in.
    await page.mouse.click(x, y)
    await expect(list(page)).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.map!.getZoom())).toBeGreaterThan(zoom + 1)
  })

  test('the list stays on the screen and does not cover its icon', async ({ page }) => {
    await openTown(page)
    for (const [x, y] of [
      [60, 60],
      [400, 30],
      [720, 400],
      [60, 400],
      [1380, 400],
      [1380, 700],
    ] as const) {
      await putTown(page, x, y)
      await page.mouse.click(x, y)
      await expect(closeButton(page)).toBeVisible()
      const box = (await list(page).boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(WIDE.width)
      expect(box.y + box.height).toBeLessThanOrEqual(WIDE.height)
      const isOverIcon =
        box.x < x + 50 && box.x + box.width > x - 50 && box.y < y + 16 && box.y + box.height > y - 16
      expect(isOverIcon, `${x} ${y} ${JSON.stringify(box)}`).toBe(false)
      await page.keyboard.press('Escape')
      await expect(list(page)).toHaveCount(0)
      await page.mouse.move(700, 600)
    }
  })

  test('a long list below its icon leaves the timeline free', async ({ page }) => {
    await openTown(page)
    await page.setViewportSize({ width: 1000, height: 400 })
    // The map takes its new size a moment later.
    await expect
      .poll(() => page.evaluate(() => window.map!.getCanvas().clientHeight))
      .toBe(400)
    // Just too high for the list to stand above.
    await putTown(page, 300, 165)
    await page.mouse.click(300, 165)
    await expect(closeButton(page)).toBeVisible()
    const box = (await list(page).boundingBox())!
    expect(box.y).toBeGreaterThan(165)
    const timeline = (await page.locator('.timeline').boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(timeline.y)
  })

  test('the list stays on a narrow screen beside an article', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1000 })
    await openTown(page, '/uk/events/test-later-open/?date=1730', TOWN.slice(0, 2))
    const { x: articleLeft } = (await article(page).boundingBox())!
    for (const x of [60, 272, 322]) {
      for (const y of [120, 500, 810]) {
        await putTown(page, x, y)
        await page.mouse.click(x, y)
        await expect(closeButton(page)).toBeVisible()
        const box = (await list(page).boundingBox())!
        expect(box.x, `${x} ${y}`).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, `${x} ${y}`).toBeLessThanOrEqual(articleLeft)
        await page.keyboard.press('Escape')
        await expect(list(page)).toHaveCount(0)
        await page.mouse.move(200, 700)
      }
    }
  })

  test('the mouse still hides a list after Back closed the one under it', async ({ page }) => {
    // No list reaches this place.
    const beside: [number, number] = [34, 47.5]
    await openTown(page)
    await click(page, AWAY)
    await expect(heading(page)).toBeVisible()
    await expect
      .poll(async () => (await merged(page)).map(({ ids }) => ids))
      .toEqual([TOWN.slice(0, 2)])
    await drawn(page)
    await click(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
    await move(page, beside)
    await waitForMouse(page)
    await rows(page).first().hover()
    await page.goBack()
    await expect(list(page)).toHaveCount(0)
    await expect.poll(async () => (await merged(page)).map(({ ids }) => ids)).toEqual([TOWN])
    await drawn(page)
    await move(page, beside)
    await waitForMouse(page)
    await move(page, TOWN_AT)
    await expect(list(page)).toBeVisible()
    await waitForMouse(page)
    await move(page, beside)
    await expect(list(page)).toHaveCount(0, { timeout: 3000 })
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  async function tap(page: Page, place: [number, number]) {
    const { x, y } = await placeOnScreen(page, place)
    await page.touchscreen.tap(x, y)
  }
  async function openByTap(page: Page) {
    await tap(page, TOWN_AT)
    await expect(closeButton(page)).toBeVisible()
  }

  test('a tap opens the list as a panel at the bottom, and Back closes it', async ({ page }) => {
    await openTown(page)
    await openByTap(page)
    await drawn(page)
    const box = (await list(page).boundingBox())!
    const dateBar = (await page.locator('.date-bar').boundingBox())!
    expect([box.x, box.width, box.y + box.height]).toEqual([0, PHONE.width, dateBar.y])
    const credits = (await page.locator('.maplibregl-ctrl-attrib').boundingBox())!
    expect(credits.y + credits.height).toBeLessThanOrEqual(box.y)
    // The whole icon stays visible.
    expect((await placeOnScreen(page, TOWN_AT)).y + 16).toBeLessThanOrEqual(credits.y + 1)

    await page.goBack()
    await expect(list(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1730')
    // Forward has nothing to open.
    await page.goForward()
    await waitForMouse(page)
    await expect(list(page)).toHaveCount(0)
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('Back from an article of the list returns to the map', async ({ page }) => {
    await openTown(page)
    await openByTap(page)
    await list(page).getByRole('button', { name: 'та сама точка' }).tap()
    await expect(heading(page)).toHaveText('Тестова подія: та сама точка')
    await expect(list(page)).toHaveCount(0)
    await page.goBack()
    await expect(article(page)).toHaveCount(0)
    await expect(list(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1730')
    await expect.poll(() => eventIds(page)).toEqual([...TOWN, 'test-later-open'].sort())
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('closing the list leaves nothing for Back', async ({ page }) => {
    await openTown(page)
    for (const close of [
      () => closeButton(page).tap(),
      // Below the era selector, also after the list moved the map.
      () => tap(page, [31.5, 50.6]),
      () => tap(page, TOWN_AT),
    ]) {
      await openByTap(page)
      // Two taps on the icon in a moment would be a double tap, which only zooms.
      await waitForMouse(page)
      await close()
      await expect(list(page)).toHaveCount(0)
      await expect.poll(() => page.evaluate(() => window.history.state)).toBeNull()
      await waitForMouse(page)
    }
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('the list takes the place of the article, which then comes back', async ({ page }) => {
    await openTown(page)
    await tap(page, AWAY)
    await expect(heading(page)).toBeVisible()
    await expect
      .poll(async () => (await merged(page)).map(({ ids }) => ids))
      .toEqual([TOWN.slice(0, 2)])
    await drawn(page)
    await openByTap(page)
    await expect(article(page)).toBeHidden()
    await expect(page.getByRole('button', { name: 'Зняти вибір' })).toBeHidden()
    await page.goBack()
    await expect(list(page)).toHaveCount(0)
    await expect(heading(page)).toBeVisible()
    await page.goBack()
    await expect(article(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1730')

    // Several presses at once close everything and stay on the site.
    await openTown(page, '/uk/events/test-later-open/?date=1730', TOWN.slice(0, 2))
    await openByTap(page)
    await page.evaluate(() => {
      for (let press = 0; press < 3; press++) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      }
    })
    await expect(article(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1730')
  })

  test('a page loaded again with an open list needs one Back', async ({ page }) => {
    await openTown(page)
    await openByTap(page)
    await page.reload()
    await expect.poll(() => page.evaluate(() => window.history.state)).toBeNull()
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('the credits stay above the list when the phone turns', async ({ page }) => {
    await openTown(page)
    await openByTap(page)
    for (const turned of [
      { width: 667, height: 375 },
      { width: 375, height: 667 },
    ]) {
      await page.setViewportSize(turned)
      await expect(list(page)).toBeVisible()
      await expect
        .poll(async () => {
          const credits = (await page.locator('.maplibregl-ctrl-attrib').boundingBox())!
          const gap = (await list(page).boundingBox())!.y - credits.y - credits.height
          return gap >= -1 && gap < 15
        }, { timeout: 5000 })
        .toBe(true)
    }
  })

  test('zooming in from the full list leaves room for the article that comes back', async ({
    page,
  }) => {
    // With an article open only neighbouring states stay, so the far events become ones.
    await page.route('**/data/uk/eras/*.json', async (route) => {
      const response = await route.fetch()
      const events = (await response.json()) as { id: string; types: string[] }[]
      const changed = events.map((event) =>
        APART.includes(event.id) ? { ...event, types: ['context'] } : event,
      )
      await route.fulfill({ response, json: changed })
    })
    await page.goto('/uk/events/test-later-open/?date=1720')
    await expect(heading(page)).toBeVisible()
    // High on the screen, where nothing covers the text under the icon.
    await drawn(page, { center: [30.06, 46.6], zoom: 5 })
    await expect.poll(() => showMore(page)).toHaveLength(1)
    const [more] = await showMore(page)
    const at = await placeOnScreen(page, APART_AT)
    await page.touchscreen.tap(at.x, at.y + more!.down)
    await expect(rows(page)).toHaveCount(5)
    await drawn(page)
    await waitForMouse(page)
    await tap(page, APART_AT)
    await expect(list(page)).toHaveCount(0)
    await expect.poll(async () => (await showMore(page)).length).toBe(0)
    await drawn(page)
    const { y: articleTop } = (await article(page).boundingBox())!
    const middle = await placeOnScreen(page, APART_AT)
    // The events stand in the middle of the free part of the screen.
    expect(Math.abs(middle.y - articleTop / 2)).toBeLessThan(40)
  })

  test('a tap on "show N more" opens the full list', async ({ page }) => {
    await page.goto('/uk/?date=1720')
    await drawn(page, { center: APART_AT, zoom: 5.5 })
    await expect.poll(() => showMore(page)).toHaveLength(1)
    const [more] = await showMore(page)
    const { x, y } = await placeOnScreen(page, APART_AT)
    await page.touchscreen.tap(x, y + more!.down)
    await expect(rows(page)).toHaveCount(5)
  })
})

for (const { language, six, two, five, more, close } of [
  {
    language: 'uk',
    six: '6 подій в одному місці',
    two: '2 події в одному місці',
    five: '5 подій',
    more: ['показати ще 2', 'показати ще 3'],
    close: 'Закрити список',
  },
  {
    language: 'en',
    six: '6 events in one place',
    two: '2 events in one place',
    five: '5 events',
    more: ['show 2 more', 'show 3 more'],
    close: 'Close the list',
  },
  {
    language: 'pl',
    six: '6 wydarzeń w jednym miejscu',
    two: '2 wydarzenia w jednym miejscu',
    five: '5 wydarzeń',
    more: ['pokaż jeszcze 2', 'pokaż jeszcze 3'],
    close: 'Zamknij listę',
  },
]) {
  test(`the list is in the language of the address: ${language}`, async ({ page }) => {
    await page.setViewportSize(WIDE)
    await openTown(page, `/${language}/?date=1730`)
    expect((await showMore(page)).map(({ text }) => text)).toEqual([more[1]])
    await click(page, TOWN_AT)
    await expect(list(page).getByRole('heading')).toHaveText(six)
    await expect(list(page).getByRole('button', { name: close })).toBeVisible()

    await openTown(page, `/${language}/events/test-later-open/?date=1730`, TOWN.slice(0, 2))
    await click(page, TOWN_AT)
    await expect(list(page).getByRole('heading')).toHaveText(two)

    await page.goto(`/${language}/?date=1720`)
    await expect.poll(async () => (await showMore(page)).map(({ text }) => text)).toEqual([more[0]])
    await drawn(page)
    const [last] = await showMore(page)
    const { x, y } = await placeOnScreen(page, APART_AT)
    await page.mouse.click(x, y + last!.down)
    await expect(list(page).getByRole('heading')).toHaveText(five)
  })
}
