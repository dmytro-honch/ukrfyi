import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGUAGES } from '../../shared/languages.ts'
import { eraAt } from '../../shared/eras.ts'
import { parseView, viewUrl, withEvent } from '../../app/view.ts'

describe('interface text', () => {
  const dir = join(import.meta.dirname, '../../app/locales')
  const texts = LANGUAGES.map(
    (language) =>
      JSON.parse(readFileSync(join(dir, `${language}.json`), 'utf8')) as Record<string, string>,
  )

  it('has a file for each language', () =>
    expect(readdirSync(dir).sort()).toEqual(LANGUAGES.map((code) => `${code}.json`).sort()))

  it('has every key in every language', () => {
    const withoutForm = (key: string) => key.replace(/_(one|few|many|other)$/, '')
    const keysOf = (text: Record<string, string>) => [...new Set(Object.keys(text).map(withoutForm))]
    for (const text of texts) {
      expect(keysOf(text)).toEqual(keysOf(texts[0]!))
      expect(Object.values(text).every((value) => value.trim() !== '')).toBe(true)
    }
  })

  it('has every plural form of each language', () => {
    LANGUAGES.forEach((language, index) => {
      const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories
      for (const key of ['events', 'eventsInOnePlace']) {
        for (const form of forms) expect(texts[index]).toHaveProperty(`${key}_${form}`)
      }
    })
  })
})

describe('the view in the address', () => {
  const open = (path: string) => {
    const url = new URL(path, 'https://ukr.fyi')
    const view = parseView(url)
    const { pathname, search } = viewUrl(view, url)
    return `${view.date && eraAt(view.date)!.id} ${pathname}${search}`
  }

  it.each([
    ['/', 'early-modern /uk/?date=1650'],
    ['/en/', 'early-modern /en/?date=1650'],
    ['/pl/?date=1700', 'early-modern /pl/?date=1700'],
    ['/uk/?date=-0800', 'prehistoric /uk/?date=-1000'],
    ['/uk/?date=1655', 'early-modern /uk/?date=1650'],
    ['/uk/?date=1655-03', 'early-modern /uk/?date=1650'],
    ['/uk/events/test-event/?date=1655-03-04', 'early-modern /uk/events/test-event/?date=1650'],
    ['/uk/?date=1650&utm_source=test', 'early-modern /uk/?date=1650&utm_source=test'],
    ['/uk/?date=yesterday', 'early-modern /uk/?date=1650'],
    ['/uk/?date=-20000', 'early-modern /uk/?date=1650'],
    ['/uk/events/test-event/?date=1700', 'early-modern /uk/events/test-event/?date=1700'],
    ['/pl/events/test-event', 'undefined /pl/events/test-event/'],
    ['/uk/events/test-event/?date=yesterday&a=1', 'undefined /uk/events/test-event/?a=1'],
    ['/uk/events/', 'early-modern /uk/?date=1650'],
    ['/uk/events/%D0%BF%20/', 'undefined /uk/events/%D0%BF%20/'],
  ])('%s opens %s', (path, expected) => expect(open(path)).toBe(expected))

  it.each([
    ['1700', '1640'], // The event ended before the date.
    ['1600', '1640'], // The event starts after the date.
    ['1640', '1640'], // It exists in a part of the step.
    ['-1000', '1640'],
  ])('at %s, picking an event of 1648 and 1649 selects %s', (date, expected) => {
    const event = { id: 'test-event', start: { date: '1648' }, end: { date: '1649' } }
    expect(withEvent({ language: 'uk', date }, event)).toEqual({
      language: 'uk',
      date: expected,
      eventId: 'test-event',
    })
  })
})
