import { expect, test, type Locator, type Page } from '@playwright/test'
import { drawn, placeOnScreen, points } from './map-page.ts'

const WIDE = { width: 1440, height: 800 }
const PHONE = { width: 360, height: 740 }
/** From the edges of the screen to the ends of the line. */
const MARGIN = 9
const WHITE = 'rgb(255, 255, 255)'

const timeline = (page: Page) => page.locator('.timeline')
const scale = (page: Page) => timeline(page).getByRole('img')
const date = (page: Page) => timeline(page).locator('.selected')
/** All dates under the line, with the selected one. */
const dates = (page: Page) => timeline(page).locator('.date')
const crosshair = (page: Page) => timeline(page).locator('.crosshair')
const span = (page: Page) => timeline(page).locator('.span')
const article = (page: Page) => page.getByRole('article')
const later = (page: Page) => page.getByRole('button', { name: 'Наступна дата' })

const boxOf = async (element: Locator) => (await element.boundingBox())!
const middleOf = async (element: Locator) => {
  const { x, width } = await boxOf(element)
  return x + width / 2
}
const colorOf = (element: Locator, property = 'color') =>
  element.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property)
/** Where a part of the line is on a screen of some width. */
const onLine = (part: number, width: number) => MARGIN + part * (width - 2 * MARGIN)
const withoutSpecialSpaces = (texts: string[]) => texts.map((text) => text.replace(/\s/g, ' '))

const LANGUAGES = [
  { language: 'uk', bce: ' до н. е.', name: 'Шкала часу' },
  { language: 'en', bce: ' BC', name: 'Timeline' },
  { language: 'pl', bce: ' p.n.e.', name: 'Oś czasu' },
]
/** The first and last dates of each era, a step in its middle and its last step. */
const ERAS = [
  ['-10000', '-0750', '-5000', '-1000'],
  ['-0750', '0375', '-0150', '0350'],
  ['0375', '1500', '0950', '1475'],
  ['1500', '1800', '1650', '1790'],
  ['1800', '1991', '1895', '1990'],
  ['1991', '2030', '2010', '2030'],
] as const

for (const { language, bce, name } of LANGUAGES) {
  for (const width of [1440, 768, 360]) {
    test(`the dates fit the screen: ${language}, ${width}px`, async ({ page }) => {
      await page.clock.setFixedTime('2030-06-15T12:00:00')
      await page.setViewportSize({ width, height: 740 })
      // The timeline needs no base map.
      await page.route(/^https:/, (route) => route.abort())
      const text = (year: string) => `${Math.abs(Number(year))}${Number(year) < 0 ? bce : ''}`
      for (const [from, to, middle, last] of ERAS) {
        for (const selected of [from, middle, last]) {
          await page.goto(`/${language}/?date=${selected}`)
          await expect(date(page)).toBeVisible()
          await page.evaluate(() => document.fonts.ready)
          const shown = withoutSpecialSpaces(await dates(page).allTextContents())
          expect([shown[0], shown.at(-1)]).toEqual([text(from), text(to)])
          expect(withoutSpecialSpaces([(await date(page).textContent())!])).toEqual([text(selected)])
          await expect(scale(page)).toHaveAccessibleName(new RegExp(`^${name}: `))

          const boxes = await timeline(page)
            .locator('.date')
            .evaluateAll((elements) =>
              elements.map((element) => {
                const { left, right, top, bottom } = element.getBoundingClientRect()
                return { text: element.textContent, left, right, top, bottom }
              }),
            )
          for (const [index, box] of boxes.entries()) {
            expect(box.left, box.text).toBeGreaterThanOrEqual(0)
            expect(box.right, box.text).toBeLessThanOrEqual(width)
            for (const other of boxes.slice(index + 1)) {
              const isApart =
                box.right <= other.left ||
                other.right <= box.left ||
                box.bottom <= other.top ||
                other.bottom <= box.top
              expect(isApart, `${selected}: ${JSON.stringify([box, other])}`).toBe(true)
            }
          }
        }
      }
    })
  }
}

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE })

  test('the timeline is as wide as the screen, below the buttons and the credits', async ({ page }) => {
    for (const width of [1440, 1000, 768]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/uk/?date=1650')
      const box = await boxOf(timeline(page))
      expect([box.x, box.width, box.y + box.height]).toEqual([0, width, 800])
      const buttons = await boxOf(page.locator('.date-bar'))
      const credits = await boxOf(page.locator('.maplibregl-ctrl-attrib'))
      expect(credits.y + credits.height).toBeLessThanOrEqual(box.y)
      expect(buttons.y + buttons.height).toBeLessThanOrEqual(credits.y)
    }
  })

  test('the crosshair stands at the date and moves with it', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    expect(await middleOf(crosshair(page))).toBeCloseTo(onLine(150 / 300, WIDE.width), 0)
    await later(page).click()
    await expect(date(page)).toHaveText('1660')
    expect(await middleOf(crosshair(page))).toBeCloseTo(onLine(160 / 300, WIDE.width), 0)
    // The date starts at the left edge of its point.
    expect((await boxOf(date(page))).x).toBeCloseTo(onLine(160 / 300, WIDE.width) - 4, 0)
  })

  test('the last era ends at the current year', async ({ page }) => {
    await page.clock.setFixedTime('2030-06-15T12:00:00')
    await page.goto('/uk/events/test-contemporary-second/?date=2030')
    await expect(dates(page).last()).toHaveText('2030')
    expect(await middleOf(crosshair(page))).toBeCloseTo(onLine(1, WIDE.width), 0)
    // The event has no end.
    const { x, width } = await boxOf(span(page))
    expect(x + width).toBeCloseTo(onLine(1, WIDE.width), 0)
  })

  test('the span, the date and the crosshair have the colour of the event', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    const output = page.locator('.date-bar output')
    const colors = async () => [
      await colorOf(output),
      await colorOf(date(page)),
      await crosshair(page).evaluate((node) => getComputedStyle(node).fill),
    ]
    await expect(span(page)).toHaveCount(0)
    await expect(timeline(page).locator('.flag')).toHaveCount(2)
    expect(await colors()).toEqual([WHITE, WHITE, WHITE])

    const { x, y } = await placeOnScreen(page, [36.8, 50])
    await page.mouse.click(x, y)
    await expect(page).toHaveURL('/uk/events/test-entries/?date=1650')
    await expect(span(page)).toHaveCount(1)
    const box = await boxOf(span(page))
    // 1650 to 1679.
    expect(box.x).toBeCloseTo(onLine(150 / 300, WIDE.width), 0)
    expect(box.x + box.width).toBeCloseTo(onLine(179 / 300, WIDE.width), 0)
    const blue = 'rgb(0, 132, 255)'
    expect((await points(page))['test-entries']).toBe('#0084ff')
    expect(await colors()).toEqual([blue, blue, blue])
    expect(await colorOf(span(page), 'background-color')).toBe(blue)

    const flags = timeline(page).locator('.flag')
    await expect(flags).toHaveCount(2)
    const [first, last] = [await boxOf(flags.first()), await boxOf(flags.last())]
    // The pole of a flag is 2 pixels wide and stands in the middle of the end of the line.
    expect(first.x + 1).toBeCloseTo(MARGIN, 0)
    expect(last.x + last.width - 1).toBeCloseTo(WIDE.width - MARGIN, 0)

    await page.getByRole('button', { name: 'Закрити статтю' }).click()
    await expect(span(page)).toHaveCount(0)
    expect(await colors()).toEqual([WHITE, WHITE, WHITE])
  })

  test('a military event has its own colour, also before its era loads', async ({ page }) => {
    await page.route('**/data/uk/eras/*.json', (route) => route.abort())
    await page.goto('/uk/events/test-military/?date=1650')
    await expect(span(page)).toHaveCSS('background-color', 'rgb(255, 30, 0)')
    await expect(date(page)).toHaveCSS('color', 'rgb(255, 30, 0)')
  })

  test('an event in two eras shows the part that lies in the open era', async ({ page }) => {
    await page.goto('/uk/events/test-two-eras/?date=1475')
    await expect(span(page)).toHaveCount(1)
    let box = await boxOf(span(page))
    expect(box.x).toBeCloseTo(onLine((1480 - 375) / 1125, WIDE.width), 0)
    expect(box.x + box.width).toBeCloseTo(onLine(1, WIDE.width), 0)
    await later(page).click()
    await expect(dates(page).first()).toHaveText('1500')
    box = await boxOf(span(page))
    expect(box.x).toBeCloseTo(onLine(0, WIDE.width), 0)
    expect(box.x + box.width).toBeCloseTo(onLine(20 / 300, WIDE.width), 0)
  })

  test('an event of a single year is a dot, not a line', async ({ page }) => {
    await page.goto('/uk/events/test-place-second/?date=1730')
    await expect(span(page)).toHaveCount(1)
    const { width, height } = await boxOf(span(page))
    expect([width, height]).toEqual([4, 4])
    expect(await middleOf(span(page))).toBeCloseTo(onLine(231 / 300, WIDE.width), 0)
  })

  test('a neighbouring state never shows on the timeline', async ({ page }) => {
    // The address of a neighbouring state is like that of an unknown event.
    let answer = () => {}
    const wait = new Promise<void>((resolve) => (answer = resolve))
    await page.route('**/data/uk/events/*.json', async (route) => {
      await wait
      await route.continue()
    })
    const era = page.waitForResponse('**/data/uk/eras/early-modern.json')
    await page.goto('/uk/events/test-context/?date=1650')
    await era
    await page.waitForTimeout(300)
    await expect(date(page)).toHaveCSS('color', WHITE)
    await expect(span(page)).toHaveCount(0)
    answer()
    await expect(page.getByRole('alert')).toHaveText('Такої події не існує.')
  })

  test('a click, a drag and the wheel on the timeline do nothing', async ({ page }) => {
    await page.goto('/uk/events/test-entries/?date=1650')
    await expect(span(page)).toHaveCount(1)
    await drawn(page)
    const state = () =>
      page.evaluate(() => [
        window.location.href,
        window.map!.getCenter().toArray(),
        window.map!.getZoom(),
        String(window.getSelection()),
      ])
    const before = await state()
    const { y } = await boxOf(timeline(page))
    for (const x of [30, 400, 720, 1400]) {
      await page.mouse.click(x, y + 27)
      await page.mouse.dblclick(x, y + 42)
    }
    await page.mouse.move(1000, y + 27)
    await page.mouse.down()
    await page.mouse.move(300, y + 40, { steps: 5 })
    await page.mouse.up()
    await page.mouse.wheel(0, 300)
    await page.waitForTimeout(500)
    expect(await state()).toEqual(before)
    await expect(article(page)).toBeVisible()
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  /** The timeline is at the bottom of the screen, below another element, and nothing covers it. */
  async function expectBelow(page: Page, other: Locator) {
    const box = await boxOf(timeline(page))
    const { height, width } = page.viewportSize()!
    expect([box.x, box.width, box.y + box.height]).toEqual([0, width, height])
    const above = await boxOf(other)
    expect(above.y + above.height).toBeLessThanOrEqual(box.y)
    for (const element of [date(page), crosshair(page), dates(page).first()]) {
      expect(
        await element.evaluate((node) => {
          const { x, y, width, height } = node.getBoundingClientRect()
          const top = document.elementFromPoint(x + width / 2, y + height / 2)
          return top?.closest('.timeline') !== null
        }),
      ).toBe(true)
    }
  }

  test('the timeline stays below an article', async ({ page }) => {
    await page.goto('/uk/events/test-entries/?date=1650')
    await expect(article(page)).toContainText('Перший тестовий запис')
    await expectBelow(page, article(page))
    await page.getByRole('button', { name: 'Розгорнути статтю' }).tap()
    await expect(article(page)).toHaveClass(/expanded/)
    await expectBelow(page, article(page))
    await expect(span(page)).toBeInViewport()
  })

  test('the timeline stays below the list of events, and a tap on it does nothing', async ({ page }) => {
    await page.goto('/uk/?date=1730')
    await drawn(page, { center: [31, 49.5], zoom: 5.5 })
    const town = await placeOnScreen(page, [30.027, 49.51])
    await page.touchscreen.tap(town.x, town.y)
    const list = page.getByRole('region', { name: /поді/ })
    await expect(list).toBeVisible()
    await expectBelow(page, list)
    await drawn(page)
    const center = () => page.evaluate(() => window.map!.getCenter().toArray())
    const before = await center()

    const { y } = await boxOf(timeline(page))
    await page.touchscreen.tap(200, y + 27)
    const session = await page.context().newCDPSession(page)
    for (const [type, x] of [
      ['touchStart', 300],
      ['touchMove', 200],
      ['touchMove', 60],
      ['touchEnd', undefined],
    ] as const) {
      const touchPoints = x === undefined ? [] : [{ x, y: y + 27 }]
      await session.send('Input.dispatchTouchEvent', { type, touchPoints })
    }
    await page.waitForTimeout(500)
    expect(await center()).toEqual(before)
    await expect(page).toHaveURL('/uk/?date=1730')
    await expect(date(page)).toHaveText('1730')
    await expect(list).toBeVisible()
  })

  test('"Unselect" leaves the date buttons free on a short narrow screen', async ({ page }) => {
    for (const width of [320, 360, 479, 480]) {
      await page.setViewportSize({ width, height: 400 })
      await page.goto('/uk/events/test-entries/?date=1650')
      await expect(article(page)).toContainText('Перший тестовий запис')
      const button = await boxOf(page.getByRole('button', { name: 'Зняти вибір' }))
      for (const other of [page.locator('.date-buttons'), page.locator('.era'), article(page)]) {
        const box = await boxOf(other)
        const isApart =
          box.x + box.width <= button.x ||
          button.x + button.width <= box.x ||
          box.y + box.height <= button.y ||
          button.y + button.height <= box.y
        expect(isApart, `${width}: ${JSON.stringify([box, button])}`).toBe(true)
      }
    }
  })

  test('the timeline follows a phone that turns', async ({ page }) => {
    await page.goto('/uk/events/test-culture/?date=1650')
    await expect(article(page)).toContainText('Вигадана подія')
    const count = await dates(page).count()
    await page.setViewportSize({ width: 740, height: 360 })
    await expect.poll(() => dates(page).count()).toBeGreaterThan(count)
    await expectBelow(page, article(page))
  })

  test('the selected event stays visible on a small turned phone', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 })
    await page.goto('/uk/events/test-culture/?date=1650')
    await expect(article(page)).toContainText('Вигадана подія')
    await drawn(page)
    const credits = await boxOf(page.locator('.maplibregl-ctrl-attrib'))
    const icon = () => placeOnScreen(page, [29, 50])
    await expect.poll(async () => (await icon()).y + 14).toBeLessThanOrEqual(credits.y)
    expect((await icon()).y - 14).toBeGreaterThanOrEqual(0)
  })
})
