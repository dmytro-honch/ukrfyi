import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGUAGES } from '../../shared/languages.ts'
import { parseView, viewUrl } from '../../app/view.ts'

describe('interface text', () => {
  const dir = join(import.meta.dirname, '../../app/locales')
  const texts = LANGUAGES.map(
    (language) =>
      JSON.parse(readFileSync(join(dir, `${language}.json`), 'utf8')) as Record<string, string>,
  )

  it('has a file for each language', () =>
    expect(readdirSync(dir).sort()).toEqual(LANGUAGES.map((code) => `${code}.json`).sort()))

  it('has every key in every language', () => {
    for (const text of texts) {
      expect(Object.keys(text)).toEqual(Object.keys(texts[0]!))
      expect(Object.values(text).every((value) => value.trim() !== '')).toBe(true)
    }
  })
})

describe('the view in the address', () => {
  const open = (path: string) => {
    const url = new URL(path, 'https://ukr.fyi')
    const view = parseView(url)
    const { pathname, search } = viewUrl(view, url)
    return `${view.era.id} ${pathname}${search}`
  }

  it.each([
    ['/', 'early-modern /uk/?date=1650'],
    ['/en/', 'early-modern /en/?date=1650'],
    ['/pl/?date=1700', 'early-modern /pl/?date=1700'],
    ['/uk/?date=-0800', 'prehistoric /uk/?date=-0800'],
    ['/uk/?date=1650&utm_source=test', 'early-modern /uk/?date=1650&utm_source=test'],
    ['/uk/?date=yesterday', 'early-modern /uk/?date=1650'],
    ['/uk/?date=-20000', 'early-modern /uk/?date=1650'],
  ])('%s opens %s', (path, expected) => expect(open(path)).toBe(expected))
})
