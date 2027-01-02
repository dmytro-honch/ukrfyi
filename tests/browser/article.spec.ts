import { expect, test, type Page } from '@playwright/test'
import { drawn, eventIds, labels, placeOnScreen } from './map-page.ts'

const WIDE = { width: 1440, height: 800 }
const PHONE = { width: 360, height: 740 }

const CULTURE: [number, number] = [29, 50]
const ENTRIES: [number, number] = [36.8, 50]
const NEIGHBOUR_AREA: [number, number] = [36, 48]
/** Closer than at first: at 360 px the events of the whole country are partly merged. */
const APART = { center: [30, 49.5] as [number, number], zoom: 5.5 }
const EMPTY: [number, number] = [30, 46.8]

const article = (page: Page) => page.getByRole('article')
const heading = (page: Page) => article(page).getByRole('heading', { level: 2 })
const unselect = (page: Page) => page.getByRole('button', { name: 'Зняти вибір' })
const closeButton = (page: Page) => page.getByRole('button', { name: 'Закрити статтю' })

async function click(page: Page, place: [number, number]) {
  const { x, y } = await placeOnScreen(page, place)
  await page.mouse.click(x, y)
}

const height = async (page: Page) => (await article(page).boundingBox())!.height

/** The other events are on the map again, not only the selected one and a neighbouring state. */
const expectAllEvents = (page: Page) =>
  expect
    .poll(() => eventIds(page))
    .toEqual(expect.arrayContaining(['test-culture', 'test-long-text', 'test-people', 'test-state']))

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE })

  test('a click on a point or an area opens the article and changes the address', async ({
    page,
  }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    await click(page, CULTURE)
    await expect(heading(page)).toHaveText('Тестова подія: культура')
    await expect(article(page)).toContainText('1650')
    await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
    await expect(page).toHaveTitle('Тестова подія: культура — Хронологічна карта України')

    await page.goto('/uk/?date=1650')
    await drawn(page)
    await click(page, [25.2, 47.4])
    await expect(page).toHaveURL('/uk/events/test-large-area/?date=1650')
  })

  for (const [what, zoom, place, id] of [
    ['a point inside an area of another event', 5.5, [26, 48], 'test-economy'],
    ['a small area inside a larger one', 5.5, [27.45, 48.4], 'test-small-area'],
  ] as const) {
    test(`a click picks one event: ${what}`, async ({ page }) => {
      await page.goto('/uk/?date=1650')
      await drawn(page, { center: [28, 49], zoom })
      await click(page, [...place])
      await expect(page).toHaveURL(`/uk/events/${id}/?date=1650`)
    })
  }

  test('the header shows how long the event lasts, and the text the dates of its entry', async ({
    page,
  }) => {
    const dates = article(page).locator('header span').first()
    for (const [date, entry] of [
      ['1650', '1650 – 1659'],
      ['1670', undefined],
    ] as const) {
      await page.goto(`/uk/events/test-entries/?date=${date}`)
      await expect(dates).toHaveText('1650 – 1679')
      const entries = article(page).locator('.article-text h3').filter({ hasText: /^1/ })
      if (entry) await expect(entries).toHaveText([entry])
      else await expect(entries).toHaveCount(0)
    }
    await page.goto('/uk/events/test-place-second/')
    await expect(dates).toHaveText('1731')
    await page.goto('/uk/events/test-later-open/')
    await expect(dates).toHaveText(/^1700 – дотепер$/)
  })

  test('a neighbouring state and the empty map leave the selection unchanged', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    for (const place of [NEIGHBOUR_AREA, EMPTY]) {
      await click(page, place)
      await expect(article(page)).toHaveCount(0)
      await expect(page).toHaveURL('/uk/?date=1650')
    }
    await click(page, CULTURE)
    await expect(heading(page)).toBeVisible()
    await drawn(page)
    for (const place of [[35, 48.4], EMPTY] as [number, number][]) {
      await click(page, place)
      await expect(heading(page)).toHaveText('Тестова подія: культура')
      await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
    }
  })

  test('only the selected event with its name and the neighbouring state stay', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    await click(page, CULTURE)
    await expect.poll(() => eventIds(page)).toEqual(['test-context', 'test-culture'])
    await drawn(page)
    expect((await labels(page, 'state-names')).sort()).toEqual([
      'Тестова подія: культура',
      'Тестова подія: сусідня держава',
    ])
  })

  test('the text follows the date', async ({ page }) => {
    const entries = article(page).locator('section').filter({ hasNotText: 'Джерела' })
    await page.goto('/uk/events/test-entries/?date=1650')
    await expect(entries).toHaveText([/^1650 – 1659\s*Перший тестовий запис із посиланням\./])
    await page.goto('/uk/events/test-entries/?date=1660')
    await expect(entries).toHaveText([
      /^1660 – березень 1665\s*Другий тестовий запис\.$/,
      /^5 травня 1664 – 1669\s*Третій тестовий запис\.$/,
    ])
    await page.goto('/uk/events/test-entries/?date=1670')
    await expect(article(page)).toContainText('Загальний опис вигаданої події.')
    await expect(entries).toHaveCount(0)
  })

  test('Markdown shows as formatted text and HTML does not run', async ({ page }) => {
    await page.goto('/uk/events/test-entries/?date=1650')
    await expect(article(page).locator('strong')).toHaveText('тестовий')
    await expect(article(page).getByRole('link', { name: 'посиланням' })).toHaveAttribute(
      'href',
      'https://example.com/',
    )
    await expect(article(page).locator('script, img')).toHaveCount(0)
    expect(await page.evaluate(() => 'scriptRan' in window)).toBe(false)
  })

  test('an image shows with its caption, author, source and license', async ({ page }) => {
    await page.goto('/uk/events/test-image/?date=1650')
    const image = article(page).getByRole('img', { name: 'Тестове зображення' })
    await expect(image).toHaveAttribute('src', 'https://images.ukr.fyi/test-2.webp')
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
      .toBe(1200)
    const caption = article(page).locator('figcaption')
    for (const text of [
      'Тестове зображення',
      'Автор: ukrfyi (тест)',
      'Джерело: створено для перевірки сайту',
      'Ліцензія: CC0 1.0',
    ]) {
      await expect(caption).toContainText(text)
    }
  })

  test('the article can be requested again after a failure', async ({ page }) => {
    const file = '**/data/uk/events/test-culture.json'
    await page.route(file, (route) => route.abort())
    await page.goto('/uk/events/test-culture/')
    await expect(article(page).getByRole('alert')).toContainText('Не вдалося завантажити статтю.')
    await expect(page).toHaveURL('/uk/events/test-culture/')
    await page.unroute(file)
    await page.getByRole('button', { name: 'Спробувати ще раз' }).click()
    await expect(article(page)).toContainText('Вигадана подія для перевірки сайту.')
    await expect(page).toHaveURL('/uk/events/test-culture/?date=1650')
    await expect(article(page).getByRole('alert')).toHaveCount(0)
  })

  test('a link without a date opens the step of the start of the event', async ({ page }) => {
    await page.goto('/uk/events/test-early/')
    await expect(page).toHaveURL('/uk/events/test-early/?date=1640')
    await expect(heading(page)).toHaveText('Тестова подія: початок між датами')
    await expect.poll(() => eventIds(page)).toEqual(['test-early'])
  })

  for (const id of ['no-such-event', 'test-context']) {
    test(`a link to ${id} shows the map with a message`, async ({ page, request }) => {
      const address = `/uk/events/${id}/`
      expect((await request.get(address)).status()).toBe(404)
      await page.goto(address)
      await expect(page.getByRole('alert')).toHaveText('Такої події не існує.')
      await expect(article(page)).toHaveCount(0)
      await expect(page).toHaveURL('/uk/?date=1650')
      await expectAllEvents(page)
      await drawn(page)
      await click(page, CULTURE)
      await expect(heading(page)).toBeVisible()
      await expect(page.getByRole('alert')).toHaveCount(0)
    })
  }

  test('the message about an unknown event does not come back after another event', async ({
    page,
  }) => {
    await page.route('**/data/uk/events/test-culture.json', (route) => route.abort())
    await page.goto('/uk/events/no-such-event/')
    await expect(page.getByRole('alert')).toHaveText('Такої події не існує.')
    await expectAllEvents(page)
    await drawn(page)
    await click(page, CULTURE)
    await expect(heading(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page).toHaveURL('/uk/?date=1650')
    await expect(article(page)).toHaveCount(0)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('the Esc key closes an event, also while the map still draws it', async ({ page }) => {
    // An older answer of the map could replace a newer one, but not every time.
    for (let attempt = 1; attempt <= 5; attempt++) {
      await page.goto('/uk/events/test-culture/?date=1650')
      await expect(heading(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(article(page)).toHaveCount(0)
      await expect(page).toHaveURL('/uk/?date=1650')
      await expectAllEvents(page)
    }
  })

  test('closing twice at once stays on the site', async ({ page }) => {
    await page.goto('about:blank')
    await page.goto('/uk/?date=1650')
    await drawn(page)
    await click(page, CULTURE)
    await expect(heading(page)).toBeVisible()
    await page.evaluate(() => {
      for (let press = 0; press < 3; press++) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      }
    })
    await expect(page).toHaveURL('/uk/?date=1650')
    await expectAllEvents(page)
  })

  test('the map moves only to show a point that the article covers', async ({ page }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page)
    const before = await placeOnScreen(page, CULTURE)
    await click(page, CULTURE)
    await expect(heading(page)).toBeVisible()
    await drawn(page)
    expect(await placeOnScreen(page, CULTURE)).toEqual(before)
    await closeButton(page).click()
    await expectAllEvents(page)

    const covered = await placeOnScreen(page, ENTRIES)
    const zoom = await page.evaluate(() => window.map!.getZoom())
    await click(page, ENTRIES)
    await expect(heading(page)).toHaveText('Тестова подія: записи за датами')
    const { x: left } = (await article(page).boundingBox())!
    expect(covered.x).toBeGreaterThan(left)
    await expect.poll(async () => (await placeOnScreen(page, ENTRIES)).x).toBeLessThan(left - 10)
    await drawn(page)
    const after = await placeOnScreen(page, ENTRIES)
    expect(after.x).toBeGreaterThan(left - 30)
    expect(after.y).toBeCloseTo(covered.y, 0)
    expect(await page.evaluate(() => window.map!.getZoom())).toBe(zoom)
  })
})

for (const [name, viewport] of [
  ['1440px', WIDE],
  ['360px', PHONE],
] as const) {
  test.describe(`at ${name}`, () => {
    test.use({ viewport })

    for (const [way, close] of [
      ['✕', (page: Page) => closeButton(page).click()],
      ['"Unselect"', (page: Page) => unselect(page).click()],
      ['a click on the event', (page: Page) => click(page, CULTURE)],
    ] as const) {
      test(`${way} closes the article, and Back does not open it again`, async ({ page }) => {
        await page.goto('/uk/?date=1650')
        await drawn(page, APART)
        await click(page, CULTURE)
        await expect(heading(page)).toHaveText('Тестова подія: культура')
        await expect.poll(() => eventIds(page)).not.toContain('test-long-text')
        await drawn(page)
        await close(page)
        await expect(article(page)).toHaveCount(0)
        await expect(unselect(page)).toHaveCount(0)
        await expect(page).toHaveURL('/uk/?date=1650')
        await expectAllEvents(page)
        await expect(page).toHaveTitle('Хронологічна карта України')
        await page.goBack()
        expect(page.url()).toBe('about:blank')
      })
    }

    test('Back closes an event that the visitor picked', async ({ page }) => {
      await page.goto('/uk/?date=1650')
      await drawn(page, APART)
      await click(page, CULTURE)
      await expect(heading(page)).toBeVisible()
      await page.goBack()
      await expect(article(page)).toHaveCount(0)
      await expect(page).toHaveURL('/uk/?date=1650')
      await expectAllEvents(page)
    })

    test('the header stays while a long article scrolls', async ({ page }) => {
      await page.goto('/uk/events/test-long-text/?date=1650')
      await expect(article(page)).toContainText('Абзац 20.')
      const expand = page.getByRole('button', { name: 'Розгорнути статтю' })
      if (viewport === PHONE) await expand.click()
      const before = await closeButton(page).boundingBox()
      await article(page).getByText('Абзац 5.').hover()
      await page.mouse.wheel(0, 5000)
      await expect(article(page).getByText('Тестове джерело')).toBeInViewport({ ratio: 1 })
      await expect(article(page).getByText('Абзац 1.')).not.toBeInViewport()
      expect(await closeButton(page).boundingBox()).toEqual(before)
      await expect(heading(page)).toBeInViewport({ ratio: 1 })
    })

    test('the article, its buttons and the credits do not cover each other', async ({ page }) => {
      await page.goto('/uk/events/test-long-text/?date=1650')
      await expect(article(page)).toContainText('Абзац 20.')
      await drawn(page)
      const boxes = await Promise.all(
        [article(page), unselect(page), page.locator('.maplibregl-ctrl-attrib')].map(
          async (element) => (await element.boundingBox())!,
        ),
      )
      for (const [index, a] of boxes.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(0)
        expect(a.x + a.width).toBeLessThanOrEqual(viewport.width)
        expect(a.y + a.height).toBeLessThanOrEqual(viewport.height)
        for (const b of boxes.slice(index + 1)) {
          const apart =
            a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
          expect(apart, JSON.stringify([a, b])).toBe(true)
        }
      }
    })
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  test('the article opens collapsed; the button and the header expand and collapse it', async ({
    page,
  }) => {
    await page.goto('/uk/?date=1650')
    await drawn(page, APART)
    const { x, y } = await placeOnScreen(page, [28, 50])
    // A finger rarely hits the middle of a point.
    await page.touchscreen.tap(x - 10, y - 8)
    await expect(heading(page)).toBeInViewport({ ratio: 1 })
    await expect(article(page).getByText('Абзац 1.')).toBeInViewport()
    const collapsed = await height(page)
    expect(collapsed).toBeLessThan(PHONE.height / 4)

    const expand = page.getByRole('button', { name: 'Розгорнути статтю' })
    const collapse = page.getByRole('button', { name: 'Згорнути статтю' })
    await expand.tap()
    expect(await height(page)).toBeGreaterThan(PHONE.height * 0.75)
    await expect(unselect(page)).toBeHidden()
    await article(page).locator('.article-text').evaluate((text) => text.scrollTo(0, 500))
    await collapse.tap()
    expect(await height(page)).toBe(collapsed)
    await expect(article(page).getByText('Абзац 1.')).toBeInViewport()
    await expect(unselect(page)).toBeVisible()

    await heading(page).tap()
    expect(await height(page)).toBeGreaterThan(PHONE.height * 0.75)
    await heading(page).tap()
    expect(await height(page)).toBe(collapsed)
  })

  test('a tap between two points picks the nearer one', async ({ page }) => {
    for (const [share, id] of [
      [0.45, 'test-long-text'],
      [0.55, 'test-culture'],
    ] as const) {
      await page.goto('/uk/?date=1650')
      // Here the points are about 37 pixels apart, and a finger between them reaches both.
      await drawn(page, { center: [28.5, 50], zoom: 4.75 })
      const [left, right] = [await placeOnScreen(page, [28, 50]), await placeOnScreen(page, CULTURE)]
      expect(right.x - left.x).toBeGreaterThan(32)
      expect(right.x - left.x).toBeLessThan(42)
      await page.touchscreen.tap(left.x + (right.x - left.x) * share, left.y)
      await expect(page).toHaveURL(`/uk/events/${id}/?date=1650`)
    }
  })

  test('swipes do not open, close or resize the article', async ({ page }) => {
    await page.goto('/uk/events/test-long-text/?date=1650')
    await expect(article(page)).toContainText('Абзац 20.')
    const session = await page.context().newCDPSession(page)
    const swipe = async (y: number, distance: number) => {
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: at === undefined ? [] : [{ x: 120, y: at }],
        })
      await touch('touchStart', y)
      for (let step = 1; step <= 10; step++) await touch('touchMove', y + (distance * step) / 10)
      await touch('touchEnd')
    }
    for (const state of ['collapsed', 'expanded']) {
      if (state === 'expanded') await page.getByRole('button', { name: 'Розгорнути статтю' }).tap()
      const before = (await article(page).boundingBox())!
      // From the header and from the text.
      for (const offset of [20, 90]) {
        for (const distance of [-200, 200]) {
          const start = Math.min(before.y + offset, PHONE.height - 10)
          await swipe(start, distance)
          await page.waitForTimeout(300)
          expect(await article(page).boundingBox(), `${state} ${offset} ${distance}`).toEqual(before)
        }
      }
    }
  })
})

for (const { language, title, description, buttons, unknown } of [
  {
    language: 'uk',
    title: 'Тестова подія: культура',
    description: 'Вигадана подія для перевірки сайту.',
    buttons: ['Розгорнути статтю', 'Закрити статтю', 'Зняти вибір'],
    unknown: 'Такої події не існує.',
  },
  {
    language: 'en',
    title: 'Test event: culture',
    description: 'A made-up event for testing the site.',
    buttons: ['Expand the article', 'Close the article', 'Unselect'],
    unknown: 'This event does not exist.',
  },
  {
    language: 'pl',
    title: 'Wydarzenie testowe: kultura',
    description: 'Zmyślone wydarzenie do testowania strony.',
    buttons: ['Rozwiń artykuł', 'Zamknij artykuł', 'Usuń wybór'],
    unknown: 'Takie wydarzenie nie istnieje.',
  },
]) {
  test(`the address of an event opens it in its language: ${language}`, async ({ page, request }) => {
    const address = `/${language}/events/test-culture/`
    const html = await (await request.get(address)).text()
    expect(html).toContain(`<html lang="${language}">`)
    expect(html).toContain(`<title>${title} — `)
    expect(html).toContain(`<meta property="og:title" content="${title}" />`)
    expect(html).toContain(`<meta name="description" content="${description}" />`)
    expect(html).toContain('<meta name="robots" content="noindex">')

    await page.setViewportSize(PHONE)
    await page.goto(address)
    await expect(heading(page)).toHaveText(title)
    await expect(article(page)).toContainText(description)
    await expect(page).toHaveURL(`${address}?date=1650`)
    for (const name of buttons) await expect(page.getByRole('button', { name })).toBeVisible()

    await page.goto(`/${language}/events/no-such-event/`)
    await expect(page.getByRole('alert')).toHaveText(unknown)
    await expect(page.locator('html')).toHaveAttribute('lang', language)
  })
}
