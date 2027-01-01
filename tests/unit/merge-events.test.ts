import { describe, expect, it } from 'vitest'
import {
  areInOnePlace,
  levelIndex,
  mergeEvents,
  separationZoom,
  type Level,
  type MapEvent,
} from '../../app/map/merge-events.ts'

/** Pixels per degree of longitude at zoom 3; at the equator also per degree of latitude. */
const DEGREE = (512 * 2 ** 3) / 360

/** An event at a place of the screen at zoom 3, in pixels right of and below the middle of the world. */
const event = (id: string, x: number, y: number, change: Partial<MapEvent> = {}): MapEvent => ({
  id,
  type: 'social',
  isState: false,
  isMapOnly: false,
  point: [x / DEGREE, -y / DEGREE],
  areaSize: 0,
  start: 0,
  name: { lines: ['name'], width: 40 },
  ...change,
})
const state = (id: string, x: number, y: number, lines: number, change: Partial<MapEvent> = {}) =>
  event(id, x, y, {
    type: 'state',
    isState: true,
    name: { lines: Array<string>(lines).fill('name'), width: 120 },
    ...change,
  })
const neighbour = (id: string, x: number, y: number, lines: number, change = {}) =>
  state(id, x, y, lines, { type: 'context', isMapOnly: true, ...change })

const options = { maxTypes: 3, moreWidth: 80 }
const farthest = (events: MapEvent[], change = {}) =>
  mergeEvents(events, { ...options, ...change })[0]!
const groups = ({ icons }: Level) => icons.map(({ events }) => events.map(({ id }) => id)).sort()
const names = ({ icons }: Level) =>
  Object.fromEntries(icons.flatMap((icon) => icon.names.map(({ id, side }) => [id, side])))

describe('points that overlap', () => {
  it.each([
    ['31 px apart', 31, 0, [['a', 'b']]],
    ['33 px apart', 33, 0, [['a'], ['b']]],
    ['apart across a corner', 24, 24, [['a'], ['b']]],
  ])('%s', (_name, x, y, expected) =>
    expect(groups(farthest([event('a', 0, 0), event('b', x, y)]))).toEqual(expected),
  )

  it('merge with the merged icon that covers them', () => {
    // The merged icon of `a` and `b` is wider than a point and reaches `c`.
    const level = farthest([event('a', 0, 0), event('b', 20, 0), event('c', 48, 0)])
    expect(groups(level)).toEqual([['a', 'b', 'c']])
    expect(level.icons[0]!.point[0]).toBeCloseTo((0 + 20 + 48) / 3 / DEGREE)
  })

  it('separate at the zoom where they no longer overlap', () => {
    const levels = mergeEvents([event('a', 0, 0), event('b', 20, 0)], options)
    // 20 pixels grow to more than 32 after 0.68 of a zoom level.
    expect(levels.filter((level) => groups(level).length === 1).map(({ zoom }) => zoom)).toEqual([
      3, 3.25, 3.5,
    ])
    expect(separationZoom(levels, ['a', 'b'], 3)).toBe(3.75)
  })

  it('never merge again while the visitor zooms in', () => {
    // Made-up places that are the same in every run.
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const events = Array.from({ length: 200 }, (_, index) => {
      const [x, y] = [random() * 300, random() * 200]
      const id = `event-${index}`
      const lines = 1 + (index % 4)
      if (index % 20 === 0) return state(id, x, y, lines)
      return index % 20 === 1 ? neighbour(id, x, y, lines) : event(id, x, y, { start: index })
    })
    const levels = mergeEvents(events, options)
    expect(levels).toHaveLength(29)
    expect(levels[0]!.icons.length).toBeLessThan(100)
    expect(levels.at(-1)!.icons.length).toBeGreaterThan(190)
    levels.forEach((level, index) => {
      expect(level.icons.flatMap((icon) => icon.events)).toHaveLength(200)
      const farther = levels[index - 1]
      if (!farther) return
      const iconOf = new Map(
        farther.icons.flatMap((icon) => icon.events.map(({ id }) => [id, icon] as const)),
      )
      for (const { events: together } of level.icons) {
        expect(new Set(together.map(({ id }) => iconOf.get(id))).size).toBe(1)
      }
    })
  })
})

describe('names of states', () => {
  it('move to another side before their events merge', () => {
    const level = farthest([state('a', 0, 0, 1), state('b', 40, 0, 1)])
    expect(groups(level)).toEqual([['a'], ['b']])
    expect(names(level)).toEqual({ a: 'below', b: 'above' })
  })

  // `a` and `other` share an icon, so the name of `a` has to stand under it.
  const crowd = (lines: number) => [
    state('a', 0, 0, lines, { areaSize: 2 }),
    event('other', 5, 0),
    state('b', 5, 45, lines),
  ]

  it('merge their events when no side is free', () =>
    expect(groups(farthest(crowd(5)))).toEqual([['a', 'b', 'other']]))

  it('do not merge events when they are short', () => {
    const level = farthest(crowd(1))
    expect(groups(level)).toEqual([['a', 'other'], ['b']])
    expect(names(level)).toMatchObject({ a: 'below', b: 'below' })
  })

  it('never merge ordinary events, whose names do not show', () => {
    const name = { lines: ['a', 'b', 'c', 'd'], width: 120 }
    const level = farthest([event('a', 0, 0, { name }), event('b', 0, 40, { name })])
    expect(groups(level)).toEqual([['a'], ['b']])
    expect(names(level)).toEqual({})
  })
})

describe('a merged icon', () => {
  const events = [
    event('late', 0, 0, { type: 'culture', start: 9 }),
    event('early', 1, 0, { type: 'military', start: 5 }),
    neighbour('neighbour', 2, 0, 1),
    state('small', 3, 0, 1, { areaSize: 1 }),
    state('large', 4, 0, 1, { areaSize: 2 }),
  ]

  it('puts states first, then neighbouring states, then others by start', () =>
    expect(groups(farthest(events))).toEqual([['large', 'small', 'neighbour', 'early', 'late']]))

  it('shows different types in that order, up to a limit', () => {
    expect(farthest(events).icons[0]!.types).toEqual(['state', 'context', 'military'])
    expect(farthest(events, { maxTypes: 2 }).icons[0]!.types).toEqual(['state', 'context'])
  })

  it('shows the names of its first three events under each other', () => {
    const [icon] = farthest(events).icons
    expect(icon!.names.map(({ id, side }) => [id, side])).toEqual([
      ['large', 'below'],
      ['small', 'below'],
      ['neighbour', 'below'],
    ])
    expect(new Set(icon!.names.map(({ distance }) => distance)).size).toBe(3)
  })

  it('leaves out the name of an ordinary event that would cover another name', () => {
    const pair = [event('a', 0, 0), event('b', 10, 0)]
    expect(names(farthest(pair))).toEqual({ a: 'below', b: 'below' })
    const level = farthest([...pair, state('state', 80, 10, 1)])
    expect(groups(level)).toEqual([['a', 'b'], ['state']])
    expect(names(level)).toEqual({ state: 'below' })
  })
})

describe('"show N more"', () => {
  const crowd = ['a', 'b', 'c', 'd'].map((id, index) => event(id, index, 0, { start: index }))
  const LINE = 17

  it('stands under the names, only when there are more than three events', () => {
    const [icon] = farthest(crowd).icons
    expect(icon!.names).toHaveLength(3)
    expect(icon!.moreDistance).toBe(icon!.names.at(-1)!.distance + LINE)
    expect(farthest(crowd.slice(1)).icons[0]!.moreDistance).toBeUndefined()
  })

  it('takes the place of the names of ordinary events that leave no room for it', () => {
    // The name of the state leaves room for two lines under the icon.
    const below = state('state', 0, 75, 1)
    const above = event('above', 0, 110)
    const level = farthest([...crowd, below, above])
    const icon = level.icons.find(({ events }) => events.length === 4)!
    expect(groups(level)).toHaveLength(3)
    const bottom = icon.moreDistance! + LINE
    expect(bottom).toBeLessThanOrEqual(75 - 16)
    expect(icon.names.length).toBeLessThan(3)
  })

  it('never changes which events merge', () => {
    const others = [state('s', 0, 50, 2), neighbour('n', 60, 20, 1), event('e', 40, 40)]
    const narrow = mergeEvents([...crowd, ...others], { ...options, moreWidth: 1 })
    const wide = mergeEvents([...crowd, ...others], { ...options, moreWidth: 500 })
    expect(wide.map(groups)).toEqual(narrow.map(groups))
    const icons = wide.flatMap((level) => level.icons).filter(({ events }) => events.length > 3)
    expect(icons.length).toBeGreaterThan(0)
    expect(icons.every(({ moreDistance }) => moreDistance !== undefined)).toBe(true)
  })
})

describe('the selected event', () => {
  it('does not merge, and its name takes its place first', () => {
    const level = farthest([event('a', 0, 0), neighbour('n', 10, 0, 1)], { selectedId: 'a' })
    expect(groups(level)).toEqual([['a'], ['n']])
    expect(names(level)).toEqual({ a: 'below', n: 'right' })
  })

  it('hides the name of a neighbouring state that has no free side', () => {
    const tall = { name: { lines: Array<string>(7).fill('name'), width: 120 } }
    // Every side of the selected event has an icon, so its name stays below and covers one.
    const neighbours = [
      neighbour('n', 0, 60, 4),
      neighbour('above', 0, -60, 1),
      neighbour('left', -80, 0, 1),
      neighbour('right', 80, 0, 1),
    ]
    const level = farthest([event('a', 0, 0, tall), ...neighbours], { selectedId: 'a' })
    expect(groups(level)).toHaveLength(5)
    expect(names(level)).toMatchObject({ a: 'below' })
    expect(names(level)).not.toHaveProperty('n')
    expect(names(farthest(neighbours))).toHaveProperty('n')
  })
})

describe('zoom levels', () => {
  it.each([
    [3, 0],
    [3.24, 0],
    [4.9999999, 8],
    [10, 28],
    [11, 28],
  ])('zoom %s shows level %s', (zoom, index) => expect(levelIndex(zoom)).toBe(index))
})

describe('events in one place', () => {
  it.each([
    ['the same point', 30, true],
    ['9 km', 30.123, true],
    ['11 km', 30.151, false],
  ])('%s', (_name, longitude, expected) =>
    expect(
      areInOnePlace([
        [30, 49],
        [longitude, 49],
      ]),
    ).toBe(expected),
  )
})
