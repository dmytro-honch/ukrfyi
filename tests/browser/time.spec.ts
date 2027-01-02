import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { drawn, eventIds, merged, placeOnScreen } from './map-page.ts'

const WIDE = { width: 1440, height: 800 }
const PHONE = { width: 360, height: 740 }

const TOWN_AT: [number, number] = [30.027, 49.51]

const selector = (page: Page) => page.getByRole('button', { name: /^Епоха:/ })
const eras = (page: Page) => page.locator('.era-selector').getByRole('listitem')
const earlier = (page: Page) => page.getByRole('button', { name: 'Попередня дата' })
const later = (page: Page) => page.getByRole('button', { name: 'Наступна дата' })
const selectedDate = (page: Page) => page.locator('.date-bar output')
const reason = (page: Page) => page.getByRole('tooltip')
const article = (page: Page) => page.getByRole('article')
const list = (page: Page) => page.getByRole('region', { name: /поді/ })

const chooseEra = async (page: Page, name: string) => {
  await selector(page).click()
  await eras(page).getByRole('button', { name }).click()
}

const EVENTS = join(import.meta.dirname, 'events')
const SPANS = readdirSync(EVENTS).map((file) => {
  const { id, start, end } = JSON.parse(readFileSync(join(EVENTS, file), 'utf8')) as {
    id: string
    start: { date: string }
    end?: { date: string }
  }
  return { id, from: parseInt(start.date), to: end ? parseInt(end.date) : Infinity }
})
/** The events of some years, by their files. */
const eventsOf = (first: number, last: number) =>
  SPANS.filter(({ from, to }) => from <= last && to >= first)
    .map(({ id }) => id)
    .sort()

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE })

  test('the selector names the era and lists all six with their dates', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await expect(selector(page)).toHaveText('Епоха: Ранній новий час')
    await expect(eras(page).first()).toBeHidden()
    await selector(page).click()
    await expect(eras(page)).toHaveText([
      /^Доісторична\s*10000\sдо\sн\.\sе\.\s–\s750\sдо\sн\.\sе\.$/,
      /^Антична\s*750\sдо\sн\.\sе\.\s–\s375$/,
      /^Середньовіччя\s*375\s–\s1500$/,
      /^Ранній новий час\s*1500\s–\s1800$/,
      /^Новий час\s*1800\s–\s1991$/,
      /^Новітній час\s*1991\s–\sдотепер$/,
    ])
    await expect(eras(page).locator('[aria-current=true]')).toHaveText(/^Ранній новий час/)
  })

  test('choosing another era opens its first date without the event', async ({ page }) => {
    await page.goto('about:blank')
    await page.goto('/uk/events/test-culture/?date=1650')
    await expect(article(page)).toBeVisible()
    await chooseEra(page, 'Середньовіччя')
    await expect(page).toHaveURL('/uk/?date=0375')
    await expect(selectedDate(page)).toHaveText('375')
    await expect(article(page)).toHaveCount(0)
    await expect(eras(page).first()).toBeHidden()
    await expect.poll(() => eventIds(page)).toEqual(['test-medieval-first'])
    await expect(page.getByRole('alert')).toHaveCount(0)
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('choosing another era clears an event that the visitor picked', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    const { x, y } = await placeOnScreen(page, [29, 50])
    await page.mouse.click(x, y)
    await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
    await chooseEra(page, 'Антична')
    await expect(page).toHaveURL('/uk/?date=-0750')
    await expect(article(page)).toHaveCount(0)
    await expect.poll(() => eventIds(page)).toEqual(['test-ancient-first'])
  })

  test('choosing the open era only closes the list', async ({ page }) => {
    await page.goto('/uk/events/test-culture/?date=1650')
    await expect(article(page)).toBeVisible()
    await chooseEra(page, 'Ранній новий час')
    await expect(eras(page).first()).toBeHidden()
    await expect(article(page)).toBeVisible()
    await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
  })

  test('Esc, a click outside and the selector close only the list of eras', async ({ page }) => {
    await page.goto('/uk/events/test-culture/?date=1650')
    await drawn(page)
    const event = await placeOnScreen(page, [29, 50])
    for (const [way, close] of [
      ['Esc', () => page.keyboard.press('Escape')],
      ['the selector', () => selector(page).click()],
      ['a click in the article', () => article(page).click()],
      // Without the list these clicks would close the article.
      ['a click on the event', () => page.mouse.click(event.x, event.y)],
      ['✕ of the article', () => page.getByRole('button', { name: 'Закрити статтю' }).click()],
    ] as const) {
      await selector(page).click()
      await expect(eras(page).first(), way).toBeVisible()
      await close()
      await expect(eras(page).first(), way).toBeHidden()
      await page.waitForTimeout(200)
      await expect(article(page), way).toBeVisible()
      await expect(page, way).toHaveURL('/uk/events/test-culture/?date=1650')
    }
    await page.keyboard.press('Escape')
    await expect(article(page)).toHaveCount(0)
  })

  for (const [era, from, to, last] of [
    ['prehistoric', '-10000', '-9000', -8001],
    ['ancient', '-0750', '-0650', -551],
    ['medieval', '0375', '0400', 424],
    ['early-modern', '1500', '1510', 1519],
    ['modern', '1800', '1805', 1809],
    ['contemporary', '1991', '1992', 1992],
  ] as const) {
    test(`one press moves the date by one step and the map follows: ${era}`, async ({ page }) => {
      await page.goto(`/uk/?date=${from}`)
      await expect
        .poll(() => eventIds(page))
        .toEqual(eventsOf(Number(from), Number(to) - 1))
      expect(await eventIds(page)).toContain(`test-${era}-first`)
      await later(page).click()
      await expect(page).toHaveURL(`/uk/?date=${to}`)
      await expect.poll(() => eventIds(page)).toEqual(eventsOf(Number(to), last))
      expect(await eventIds(page)).toContain(`test-${era}-second`)
    })
  }

  test('the buttons go over the border of an era and back', async ({ page }) => {
    await page.goto('/uk/?date=1475')
    await expect(selector(page)).toHaveText('Епоха: Середньовіччя')
    await later(page).click()
    await expect(page).toHaveURL('/uk/?date=1500')
    await expect(selector(page)).toHaveText('Епоха: Ранній новий час')
    await expect.poll(() => eventIds(page)).toEqual(['test-early-modern-first', 'test-two-eras'])
    await earlier(page).click()
    await expect(page).toHaveURL('/uk/?date=1475')
    await expect(selector(page)).toHaveText('Епоха: Середньовіччя')
    await expect.poll(() => eventIds(page)).toEqual(['test-two-eras'])
  })

  test('a held button keeps moving the date until its release', async ({ page }) => {
    await page.goto('/uk/?date=1600')
    await drawn(page)
    await later(page).hover()
    await page.mouse.down()
    await page.waitForTimeout(2000)
    await page.mouse.up()
    const date = Number(await selectedDate(page).textContent())
    // A pause of 0.4 seconds, then up to 13 steps.
    expect(date).toBeGreaterThanOrEqual(1650)
    expect(date).toBeLessThanOrEqual(1740)
    await page.waitForTimeout(500)
    await expect(selectedDate(page)).toHaveText(String(date))
    await expect(page).toHaveURL(`/uk/?date=${date}`)
    await expect.poll(() => eventIds(page)).toEqual(eventsOf(date, date + 9))
    await drawn(page)
    expect(await eventIds(page)).toEqual(eventsOf(date, date + 9))
    // The next press is one step again, also with the keyboard.
    await later(page).click()
    await expect(selectedDate(page)).toHaveText(String(date + 10))
    await page.keyboard.press('Enter')
    await expect(selectedDate(page)).toHaveText(String(date + 20))
  })

  test('a held button goes on into the next era, and stops when the mouse leaves it', async ({
    page,
  }) => {
    await page.goto('/uk/?date=1450')
    await later(page).hover()
    await page.mouse.down()
    await expect.poll(async () => Number(await selectedDate(page).textContent())).toBeGreaterThan(1510)
    await page.mouse.move(700, 300)
    const date = await selectedDate(page).textContent()
    await page.waitForTimeout(500)
    await expect(selectedDate(page)).toHaveText(date!)
    await page.mouse.up()
    // The keyboard still works after a hold that ended away from the button.
    await later(page).focus()
    await page.keyboard.press('Space')
    await expect(selectedDate(page)).toHaveText(String(Number(date) + 10))
  })

  test('both buttons are inactive with an event of a single step, and say why', async ({ page }) => {
    const address = '/uk/events/test-one-step/?date=1750'
    await page.goto(address)
    await expect(article(page)).toContainText('Вигадана подія')
    for (const [button, text] of [
      [earlier(page), 'Раніше вибраної події ще не було.'],
      [later(page), 'Пізніше вибраної події вже не було.'],
    ] as const) {
      await expect(button).toHaveAttribute('aria-disabled', 'true')
      await page.mouse.move(700, 300)
      await expect(reason(page)).toHaveCount(0)
      await button.hover()
      await expect(reason(page)).toContainText(text)
      await page.mouse.move(700, 300)
      await expect(reason(page)).toHaveCount(0)
      await button.focus()
      await expect(reason(page)).toContainText(text)
      await expect(button).toHaveAccessibleDescription(new RegExp(text))
      await page.keyboard.press('Enter')
      await button.click({ force: true })
      await expect(reason(page)).toContainText(text)
      await expect(page).toHaveURL(address)
      await button.blur()
    }
    await page.mouse.move(700, 300)
    await page.getByRole('button', { name: 'Зняти вибір' }).click()
    await later(page).click()
    await expect(page).toHaveURL('/uk/?date=1760')
  })

  test('an event in two eras stays open, and the buttons stop at its ends', async ({ page }) => {
    await page.goto('/uk/events/test-two-eras/?date=1475')
    await expect(article(page)).toContainText('1480 – 1520')
    await expect(earlier(page)).toHaveAttribute('aria-disabled', 'true')
    await later(page).click()
    await expect(page).toHaveURL('/uk/events/test-two-eras/?date=1500')
    await expect(selector(page)).toHaveText('Епоха: Ранній новий час')
    await expect(article(page)).toContainText('1480 – 1520')
    await expect.poll(() => eventIds(page)).toEqual(['test-two-eras'])
    await later(page).hover()
    await page.mouse.down()
    await expect(page).toHaveURL('/uk/events/test-two-eras/?date=1520')
    await page.waitForTimeout(500)
    await page.mouse.up()
    await expect(page).toHaveURL('/uk/events/test-two-eras/?date=1520')
    await expect(reason(page)).toContainText('Пізніше вибраної події вже не було.')
    await expect(article(page)).toBeVisible()
  })

  test('the buttons stop at the first date and at the current year', async ({ page }) => {
    await page.clock.setFixedTime('2031-06-15T12:00:00')
    await page.goto('/uk/?date=-10000')
    await expect(earlier(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(later(page)).toHaveAttribute('aria-disabled', 'false')
    await earlier(page).click({ force: true })
    await expect(reason(page)).toHaveText('Це найдавніша дата на карті.')
    await expect(page).toHaveURL('/uk/?date=-10000')

    for (const path of ['/uk/', '/uk/events/test-contemporary-second/']) {
      await page.goto(`${path}?date=2030`)
      await later(page).click()
      await expect(page).toHaveURL(`${path}?date=2031`)
      await expect(later(page)).toHaveAttribute('aria-disabled', 'true')
      await expect(reason(page)).toHaveText('Це найпізніша дата на карті.')
      await expect.poll(() => eventIds(page)).toContain('test-contemporary-second')
    }
  })

  test('each step is in the address, and Back leaves the site', async ({ page, context }) => {
    await page.goto('about:blank')
    await page.goto('/uk/?date=1770')
    for (const date of ['1780', '1790', '1800']) {
      await later(page).click()
      await expect(page).toHaveURL(`/uk/?date=${date}`)
    }
    const other = await context.newPage()
    await other.goto(page.url())
    await expect(selector(other)).toHaveText('Епоха: Новий час')
    await expect(selectedDate(other)).toHaveText('1800')
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('closing a picked event keeps the date that the visitor moved to', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    const { x, y } = await placeOnScreen(page, [36.8, 50])
    await page.mouse.click(x, y)
    await expect(article(page)).toBeVisible()
    await later(page).click()
    await expect(page).toHaveURL('/uk/events/test-entries/?date=1660')
    await page.goBack()
    await expect(article(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1660')
  })

  test('a date between two steps opens the earlier step', async ({ page }) => {
    for (const date of ['1655', '1655-03']) {
      await page.goto(`/uk/?date=${date}`)
      await expect(page).toHaveURL('/uk/?date=1650')
      await expect(selectedDate(page)).toHaveText('1650')
    }
  })

  test('a link to an event at a date without it shows the map and a message', async ({ page }) => {
    await page.goto('/uk/events/test-culture/?date=1700')
    await expect(page.getByRole('alert')).toHaveText('Цієї події не було на вибрану дату.')
    await expect(page).toHaveURL('/uk/?date=1700')
    await expect(article(page)).toHaveCount(0)
    await expect.poll(() => eventIds(page)).toEqual(eventsOf(1700, 1709))
    await later(page).click()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await earlier(page).click()
    await expect(page).toHaveURL('/uk/?date=1700')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('the map stays where the visitor moved it when the era changes', async ({ page }) => {
    const center = () => page.evaluate(() => window.map!.getCenter().toArray())
    await page.goto('/uk/events/test-two-eras/?date=1475')
    await expect.poll(() => eventIds(page)).toEqual(['test-two-eras'])
    await expect(article(page)).toHaveAttribute('aria-busy', 'false')
    await drawn(page, { center: [38, 48], zoom: 7 })
    const before = await center()
    const loaded = page.waitForResponse('**/data/uk/eras/early-modern.json')
    await later(page).click()
    await loaded
    await page.waitForTimeout(700)
    await drawn(page)
    expect(await center()).toEqual(before)
  })

  test('a click on an icon of the era that the visitor left does nothing', async ({ page }) => {
    const errors: Error[] = []
    page.on('pageerror', (error) => errors.push(error))
    await page.goto('/uk/?date=1700')
    await drawn(page)
    const { x, y } = await placeOnScreen(page, [33, 49])
    // The second click comes after the page has the new era, and before the map draws it.
    await page.evaluate(
      async ({ x, y }) => {
        const era = [...document.querySelectorAll<HTMLElement>('.era-selector li button')][2]!
        era.click()
        await new Promise((resolve) => setTimeout(resolve))
        const canvas = window.map!.getCanvas()
        for (const type of ['mousedown', 'mouseup', 'click']) {
          canvas.dispatchEvent(
            new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, detail: 1 }),
          )
        }
      },
      { x, y },
    )
    await expect.poll(() => eventIds(page)).toEqual(['test-medieval-first'])
    await expect(page).toHaveURL('/uk/?date=0375')
    expect(errors).toEqual([])
  })

  test('the buttons wait for the selected event', async ({ page }) => {
    await page.route('**/data/uk/**/*.json', (route) => route.abort())
    await page.goto('/uk/events/test-culture/?date=1650')
    await expect(page.getByText('Не вдалося завантажити статтю.')).toBeVisible()
    await later(page).click({ force: true })
    await expect(reason(page)).toHaveText('Вибрана подія ще не завантажилася.')
    await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  /** The top of the date buttons. They are on the screen, and nothing covers them. */
  async function dateBarTop(page: Page) {
    for (const button of [earlier(page), later(page)]) {
      await expect(button).toBeInViewport({ ratio: 1 })
      expect(
        await button.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        }),
      ).toBe(true)
    }
    return (await page.locator('.date-bar').boundingBox())!.y
  }

  test('the buttons stay and work below an article', async ({ page }) => {
    await page.goto('/uk/events/test-entries/?date=1650')
    await expect(article(page)).toContainText('Перший тестовий запис')
    for (const [state, date] of [
      ['collapsed', '1660'],
      ['expanded', '1670'],
    ]) {
      if (state === 'expanded') await page.getByRole('button', { name: 'Розгорнути статтю' }).tap()
      const box = (await article(page).boundingBox())!
      expect(box.y + box.height, state).toBeLessThanOrEqual(await dateBarTop(page))
      await expect(selector(page)).toBeInViewport({ ratio: 1 })
      await later(page).tap()
      await expect(page).toHaveURL(`/uk/events/test-entries/?date=${date}`)
    }
    await later(page).tap({ force: true })
    await expect(reason(page)).toContainText('Пізніше вибраної події вже не було.')
    await expect(reason(page)).toBeInViewport({ ratio: 1 })
  })

  for (const size of [
    { width: 667, height: 375 },
    { width: 568, height: 320 },
  ]) {
    test(`nothing covers "Unselect" on a turned phone: ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto('/uk/events/test-culture/?date=1650')
      const button = (await page.getByRole('button', { name: 'Зняти вибір' }).boundingBox())!
      for (const other of [page.locator('.message'), selector(page), article(page)]) {
        const box = (await other.boundingBox())!
        const isApart =
          box.x + box.width <= button.x ||
          button.x + button.width <= box.x ||
          box.y + box.height <= button.y ||
          button.y + button.height <= box.y
        expect(isApart, JSON.stringify([box, button])).toBe(true)
      }
    })
  }

  test('a tap on an inactive button says why', async ({ page }) => {
    await page.goto('/uk/?date=-10000')
    await earlier(page).tap({ force: true })
    await expect(reason(page)).toHaveText('Це найдавніша дата на карті.')
  })

  test('a held finger keeps moving the date', async ({ page }) => {
    await page.goto('/uk/?date=1600')
    const { x, y } = (await later(page).boundingBox())!
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx = 0) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: x + 10 + dx, y: y + 20 }],
      })
    await touch('touchStart')
    await page.waitForTimeout(300)
    // A finger never stands quite still.
    for (let dx = 5; dx <= 25; dx += 5) await touch('touchMove', dx)
    await expect.poll(async () => Number(await selectedDate(page).textContent())).toBeGreaterThan(1640)
    await touch('touchEnd')
    const date = await selectedDate(page).textContent()
    await page.waitForTimeout(500)
    await expect(selectedDate(page)).toHaveText(date!)
  })

  test('the buttons stay and work below the list of events', async ({ page }) => {
    const ids = async () => (await merged(page)).map((icon) => icon.ids)
    const neighbours = ['test-place-context', 'test-place-neighbour']
    await page.goto('about:blank')
    await page.goto('/uk/?date=1700')
    await drawn(page, { center: [31, 49.5], zoom: 5.5 })
    const open = await placeOnScreen(page, [33, 49])
    await page.touchscreen.tap(open.x, open.y)
    await expect(article(page)).toBeVisible()
    for (const date of ['1710', '1720', '1730']) {
      await later(page).tap()
      await expect(page).toHaveURL(`/uk/events/test-later-open/?date=${date}`)
    }
    await expect.poll(ids).toEqual([neighbours])
    await drawn(page)
    const town = await placeOnScreen(page, TOWN_AT)
    await page.touchscreen.tap(town.x, town.y)
    await expect(list(page)).toBeVisible()
    const box = (await list(page).boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(await dateBarTop(page))

    // The list closes together with its icon, and the date and the article stay.
    await later(page).tap()
    await expect(list(page)).toHaveCount(0)
    await expect(article(page)).toBeVisible()
    await expect(page).toHaveURL('/uk/events/test-later-open/?date=1740')
    await page.goBack()
    await expect(article(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1740')
    await page.goBack()
    expect(page.url()).toBe('about:blank')
  })

  test('the list of events stays while the next date has the same icon', async ({ page }) => {
    // Without an end, both neighbouring states are in one place at every later date.
    await page.route('**/data/uk/eras/early-modern.json', async (route) => {
      const response = await route.fetch()
      const events = (await response.json()) as { id: string; end?: object }[]
      const json = events
        .filter(({ id }) => id.startsWith('test-place-') && /context|neighbour/.test(id))
        .map((event) => ({ ...event, end: undefined }))
      await route.fulfill({ response, json })
    })
    await page.goto('/uk/?date=1730')
    await expect.poll(() => eventIds(page)).toHaveLength(2)
    await drawn(page)
    const town = await placeOnScreen(page, TOWN_AT)
    await page.touchscreen.tap(town.x, town.y)
    await expect(list(page)).toBeVisible()
    await later(page).tap()
    await expect(page).toHaveURL('/uk/?date=1740')
    await drawn(page)
    await expect(list(page).getByRole('listitem')).toHaveCount(2)
    await page.goBack()
    await expect(list(page)).toHaveCount(0)
    await expect(page).toHaveURL('/uk/?date=1740')
  })
})

for (const { language, era, names, labels, reasons } of [
  {
    language: 'uk',
    era: 'Епоха: Доісторична',
    names: ['Доісторична', 'Антична', 'Середньовіччя', 'Ранній новий час', 'Новий час', 'Новітній час'],
    labels: ['Попередня дата', 'Наступна дата'],
    reasons: ['Це найдавніша дата', 'Раніше вибраної події', 'Пізніше вибраної події'],
  },
  {
    language: 'en',
    era: 'Era: Prehistoric',
    names: ['Prehistoric', 'Ancient', 'Medieval', 'Early Modern', 'Modern', 'Contemporary'],
    labels: ['Earlier date', 'Later date'],
    reasons: ['This is the earliest date', 'does not exist earlier', 'does not exist later'],
  },
  {
    language: 'pl',
    era: 'Epoka: Prehistoria',
    names: ['Prehistoria', 'Starożytność', 'Średniowiecze', 'Wczesna nowożytność', 'Nowożytność', 'Współczesność'],
    labels: ['Wcześniejsza data', 'Późniejsza data'],
    reasons: ['To najwcześniejsza data', 'Wcześniej wybranego wydarzenia', 'Później wybranego wydarzenia'],
  },
]) {
  test(`the eras and the reasons are in the language of the address: ${language}`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    await page.goto(`/${language}/?date=-10000`)
    const button = page.locator('.era')
    await expect(button).toHaveText(era)
    await button.click()
    await expect(eras(page).locator('span')).toHaveText(names)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: labels[0] }).focus()
    await expect(reason(page)).toContainText(reasons[0]!)

    await page.goto(`/${language}/events/test-one-step/`)
    await expect(article(page)).toHaveAttribute('aria-busy', 'false')
    for (const index of [0, 1]) {
      await page.getByRole('button', { name: labels[index] }).focus()
      await expect(reason(page)).toContainText(reasons[index + 1]!)
    }
  })
}
