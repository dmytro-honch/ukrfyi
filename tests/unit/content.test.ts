import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dataFiles, readContent, readValidEvents } from '../../build/content.ts'
import { localizedPage } from '../../build/pages.ts'

const words = { uk: 'Тест', en: 'Test', pl: 'Test' }
const square = [
  [30, 50],
  [31, 50],
  [31, 51],
  [30, 51],
  [30, 50],
]
const area = (...coordinates: number[][][]) => ({ type: 'Polygon', coordinates })
const areas = (...coordinates: number[][][][]) => ({ type: 'MultiPolygon', coordinates })
/** A small square around latitude 50.5 that starts at a longitude. */
const hole = (west: number, size = 0.2) => [
  [west, 50.4],
  [west + size, 50.4],
  [west + size, 50.4 + size],
  [west, 50.4 + size],
  [west, 50.4],
]
const raised = (ring: number[][]) => ring.map(([x, y]) => [x!, y! + 0.1])
const shape = { from: '1600', point: [30, 50] }
const image = { file: 'test.webp', caption: words, author: 'A', source: 'S', license: 'L' }

const event = {
  id: 'test-event',
  types: ['social', 'economy'],
  start: { date: '1600', approximate: true },
  end: { date: '1700-05-01' },
  title: words,
  areaColor: 'sand',
  description: words,
  shapes: [shape, { from: '1650', point: [30, 50], area: area(square), softness: 2 }],
  entries: [{ from: '1650', to: '1654', text: words }],
  images: [image],
  sources: ['Test source'],
}
const contextEvent = {
  ...event,
  types: ['context'],
  description: undefined,
  entries: [],
  images: [],
}

const withoutArea = { ...event, areaColor: undefined, shapes: [shape] }

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'ukrfyi-content-'))
})
afterEach(() => rmSync(dir, { recursive: true }))

const write = (content: unknown, file = 'test-event.json') =>
  writeFileSync(join(dir, file), typeof content === 'string' ? content : JSON.stringify(content))

describe('content check', () => {
  it.each([
    ['a full event', event],
    ['an event without an end', { ...event, end: undefined }],
    ['a state', { ...event, types: ['state'] }],
    ['a neighbouring state without an article', contextEvent],
    [
      'an area with two holes',
      {
        ...event,
        shapes: [{ ...shape, area: area(square, hole(30.2), hole(30.6)), softness: 0 }],
      },
    ],
    [
      'an area with two separate territories',
      { ...event, shapes: [{ ...shape, area: areas([square], [hole(35)]), softness: 0 }] },
    ],
    [
      'a territory in a hole of another',
      {
        ...event,
        shapes: [
          { ...shape, area: areas([square, hole(30.2, 0.4)], [raised(hole(30.3, 0.1))]), softness: 0 },
        ],
      },
    ],
    ['an event without areas and without an area colour', withoutArea],
  ])('accepts %s', (_name, content) => {
    write(content)
    expect(readContent(dir).errors).toEqual([])
  })

  const withShape = (change: object) => ({ ...event, shapes: [{ ...shape, ...change }] })
  const withArea = (...rings: number[][][]) => withShape({ area: area(...rings), softness: 1 })
  const withTerritories = (...territories: number[][][][]) =>
    withShape({ area: areas(...territories), softness: 1 })
  const withEntry = (change: object) => ({
    ...event,
    entries: [{ from: '1650', to: '1654', text: words, ...change }],
  })
  const { pl: _pl, ...twoLanguages } = words

  it.each<[string, unknown, string]>([
    ['another ID than the file name', { ...event, id: 'other' }, 'differs from the file name'],
    ['an ID that is not a slug', { ...event, id: 'Test_Event' }, 'not a lowercase Latin slug'],
    ['no types', { ...event, types: [] }, 'types: types is empty'],
    ['an unknown type', { ...event, types: ['sport'] }, 'types.0:'],
    ['a repeated type', { ...event, types: ['social', 'social'] }, 'a type is repeated'],
    ['a state with another type', { ...event, types: ['state', 'social'] }, 'state stands next to'],
    [
      'a context with another type',
      { ...contextEvent, types: ['social', 'context'] },
      'context stands next to',
    ],
    ['a context with a description', { ...contextEvent, description: words }, 'article content'],
    ['a context with entries', { ...contextEvent, entries: event.entries }, 'article content'],
    ['a context with images', { ...contextEvent, images: [image] }, 'article content'],
    ['an end before the start', { ...event, end: { date: '1599' } }, 'end: the end is before'],
    ['a broken date', { ...event, start: { date: '1600-13' } }, 'start.date: date is not'],
    ['a date that is a number', { ...event, start: { date: 1600 } }, 'start.date:'],
    ['no shapes', { ...event, shapes: [] }, 'the event has no shape'],
    ['a first shape after the start', withShape({ from: '1601' }), 'does not start on'],
    [
      'a shape after the end',
      { ...event, shapes: [shape, { ...shape, from: '1700-05-02' }] },
      'shapes.1.from: the shape is outside',
    ],
    ['an entry before the start', withEntry({ from: '1599' }), 'the entry is outside'],
    ['an entry after the end', withEntry({ to: '1700' }), 'the entry is outside'],
    ['an entry that ends before it starts', withEntry({ to: '1649' }), 'entries.0.to: the end is'],
    ['a shape without a point', withShape({ point: undefined }), 'shapes.0.point:'],
    ['latitude first', withShape({ point: [50, 130] }), 'shapes.0.point.1:'],
    ['an open area', withArea(square.slice(0, 4)), 'not a valid polygon'],
    ['an empty area', withArea(), 'shapes.0.area.coordinates:'],
    [
      'an area that crosses itself',
      withArea([
        [30, 50],
        [31, 51],
        [31, 50],
        [30, 51],
        [30, 50],
      ]),
      'not a valid polygon',
    ],
    [
      'a flat area',
      withArea([
        [30, 50],
        [31, 50],
        [32, 50],
        [30, 50],
      ]),
      'not a valid polygon',
    ],
    ['an area with a second ring outside', withArea(square, hole(35)), 'not a valid polygon'],
    [
      'an area with a hole in a hole',
      withArea(square, hole(30.2, 0.4), raised(hole(30.3, 0.1))),
      'not a valid polygon',
    ],
    [
      'two territories, one of them broken',
      withTerritories([square], [hole(35).slice(0, 4)]),
      'shapes.0.area.coordinates.1: area is not a valid polygon',
    ],
    ['no territories', withTerritories(), 'shapes.0.area.coordinates:'],
    ['a territory inside another', withTerritories([square], [hole(30.2)]), 'touch or overlap'],
    ['a territory around another', withTerritories([hole(30.2)], [square]), 'touch or overlap'],
    ['territories that cross', withTerritories([square], [hole(30.9)]), 'touch or overlap'],
    ['the same territory twice', withTerritories([square], [square]), 'touch or overlap'],
    [
      'an area of another geometry type',
      withShape({ area: { type: 'LineString', coordinates: square }, softness: 1 }),
      'shapes.0.area',
    ],
    ['an area without an area colour', { ...event, areaColor: undefined }, 'areaColor: an event with'],
    ['an unknown area colour', { ...event, areaColor: 'teal' }, 'areaColor:'],
    ['a colour value for an area', { ...event, areaColor: '#c0af4d' }, 'areaColor:'],
    ['an area colour without an area', { ...withoutArea, areaColor: 'sand' }, 'areaColor: an event without'],
    ['softness 5', withShape({ area: area(square), softness: 5 }), 'shapes.0.softness:'],
    ['softness 1.5', withShape({ area: area(square), softness: 1.5 }), 'shapes.0.softness:'],
    ['an area without softness', withShape({ area: area(square) }), 'needs a softness'],
    ['a title without Polish', { ...event, title: twoLanguages }, 'title.pl:'],
    ['an empty translation', { ...event, title: { ...words, en: ' ' } }, 'title.en: text is empty'],
    ['a description without Polish', { ...event, description: twoLanguages }, 'description.pl:'],
    ['an entry without Polish', withEntry({ text: twoLanguages }), 'entries.0.text.pl:'],
    [
      'a caption without Polish',
      { ...event, images: [{ ...image, caption: twoLanguages }] },
      'images.0.caption.pl:',
    ],
    ...['author', 'source', 'license'].map((field): [string, unknown, string] => [
      `an image without ${field}`,
      { ...event, images: [{ ...image, [field]: undefined }] },
      `images.0.${field}:`,
    ]),
    ['a field with a typo', { ...event, titel: words }, 'titel'],
    ['broken JSON', '{', 'not valid JSON'],
    ['null', 'null', 'test-event.json:'],
  ])('rejects %s', (_name, content, message) => {
    write(content)
    const { events, errors } = readContent(dir)
    expect(events).toEqual([])
    expect(errors.join('\n')).toContain(message)
    expect(errors.every((error) => error.startsWith('test-event.json: '))).toBe(true)
  })

  it('rejects an ID that another file uses', () => {
    write(event)
    write(event, 'test-other.json')
    expect(readContent(dir).errors).toContain(
      'test-other.json: id: ID "test-event" is already used in test-event.json',
    )
  })
})

describe('data files', () => {
  it('puts an event in every era it overlaps, in one language, without its article', () => {
    const shapes = [{ ...shape, from: '1400', area: area(square), softness: 3 }]
    write({ ...event, start: { date: '1400' }, shapes, entries: [] })
    const files = dataFiles(readValidEvents(dir))
    const erasWithEvent = [...files]
      .filter(([path, text]) => path.startsWith('data/uk/eras/') && text !== '[]')
      .map(([path]) => path)
    expect(erasWithEvent).toEqual(['data/uk/eras/medieval.json', 'data/uk/eras/early-modern.json'])
    expect(JSON.parse(files.get('data/uk/eras/medieval.json')!)).toEqual([
      {
        id: 'test-event',
        types: ['social', 'economy'],
        start: { date: '1400' },
        end: { date: '1700-05-01' },
        title: 'Тест',
        areaColor: 'sand',
        shapes,
      },
    ])
  })

  it('gives each event an article in one language, except a map-only event', () => {
    write(event)
    write({ ...contextEvent, id: 'test-context' }, 'test-context.json')
    const files = dataFiles(readValidEvents(dir))
    expect([...files.keys()].filter((path) => path.includes('/events/'))).toEqual([
      'data/uk/events/test-event.json',
      'data/en/events/test-event.json',
      'data/pl/events/test-event.json',
    ])
    expect(JSON.parse(files.get('data/uk/events/test-event.json')!)).toEqual({
      title: 'Тест',
      types: event.types,
      start: { date: '1600', approximate: true },
      end: { date: '1700-05-01' },
      description: 'Тест',
      entries: [{ from: '1650', to: '1654', text: 'Тест' }],
      images: [{ ...image, caption: 'Тест' }],
      sources: ['Test source'],
    })
  })
})

describe('the page of an event', () => {
  const template = '<html lang="%LANGUAGE%"><head><title>%TITLE%</title></head></html>'

  it('has the title and the description as plain text that cannot break the page', () => {
    write({
      ...event,
      title: { ...words, en: 'A "$&" <b>' },
      description: { ...words, en: '**Bold** & [link](https://example.com)\n\n"Second" </head>' },
    })
    const [file] = readValidEvents(dir)
    const description = 'Bold &amp; link &quot;Second&quot; &lt;/head&gt;'
    const html = localizedPage(template, 'en', file)
    expect(html).toContain('<html lang="en">')
    expect(html).toContain(
      '<title>A &quot;$&amp;&quot; &lt;b&gt; — Chronological Map of Ukraine</title>',
    )
    expect(html).toContain(`<meta name="description" content="${description}" />`)
    expect(html).toContain('<meta property="og:title" content="A &quot;$&amp;&quot; &lt;b&gt;" />')
    expect(html).toContain(`<meta property="og:description" content="${description}" />`)
    expect(html.match(/<\/head>/g)).toHaveLength(1)
  })

  it('keeps the words of lists, quotes and broken lines apart in the description', () => {
    const text = 'Test:\n\n- one\n- two\n\n> three\n>\n> four\n\nfive\\\nsix **se**ven'
    write({ ...event, description: { ...words, en: text } })
    const [file] = readValidEvents(dir)
    expect(localizedPage(template, 'en', file)).toContain(
      'name="description" content="Test: one two three four five six seven"',
    )
  })
})
