import { describe, expect, it } from 'vitest'
import { startOf } from '../../shared/dates.ts'
import { eraAt, ERAS, selectedPeriod, stepBeside, stepOf } from '../../shared/eras.ts'
import { EVENT_COLORS, visibleType } from '../../shared/event-types.ts'
import { entriesAt, overlaps, shapeAt } from '../../shared/events-at.ts'

const periodAt = (date: string) => selectedPeriod(eraAt(date)!, date)

describe('events at a date', () => {
  it.each([
    ['1650', '1600', '1649-12-31', false],
    ['1650', '1600', '1650', true],
    ['1650', '1659-12-31', '1670', true],
    ['1650', '1660', '1670', false],
    ['1655', '1600', '1654', false],
    ['1655', '1659', '1670', true],
    ['1655', '1660', '1670', false],
    ['1650', '1600', undefined, true],
    ['1650', '1660', undefined, false],
  ])('at %s an event from %s to %s: %s', (date, start, end, shown) => {
    const event = { start: { date: start }, end: end ? { date: end } : undefined }
    expect(overlaps(event, periodAt(date))).toBe(shown)
  })
})

describe('eras', () => {
  it.each([
    ['-10000', 'prehistoric'],
    ['-0751', 'prehistoric'],
    ['-0750', 'ancient'],
    ['0375', 'medieval'],
    ['1499-12-31', 'medieval'],
    ['1500', 'early-modern'],
    ['1800', 'modern'],
    ['1991', 'contemporary'],
    ['2026', 'contemporary'],
  ])('%s is in %s', (date, era) => expect(eraAt(date)?.id).toBe(era))

  it('has no era before the first one', () => expect(eraAt('-10001')).toBeUndefined())

  it.each([
    ['-10000', '-9000'],
    ['-1000', '-0750'], // The last step ends with the era.
    ['1400', '1425'],
    ['1990', '1991'],
    ['1991', '1992'],
  ])('the period from %s ends before %s', (date, next) =>
    expect(periodAt(date).to).toBe(startOf(next)),
  )
})

describe('the shape at a date', () => {
  const early = { from: '1600', point: [30, 50] as [number, number] }
  const late = { from: '1655', point: [31, 50] as [number, number] }

  it('is the latest one that starts before the step ends, in any file order', () => {
    expect(shapeAt({ shapes: [late, early] }, periodAt('1640'))).toBe(early)
    expect(shapeAt({ shapes: [late, early] }, periodAt('1650'))).toBe(late)
  })

  it.each([
    ['1650', '1659-12-31', 'second'],
    ['1650', '1660', 'first'],
    ['1690', '1650', 'second'],
  ])('at %s with a second shape from %s is the %s', (date, from, expected) => {
    const second = { ...late, from }
    const shown = shapeAt({ shapes: [early, second] }, periodAt(date))
    expect(shown).toBe(expected === 'second' ? second : early)
  })
})

describe('the colour of an event', () => {
  it('is the colour of the first type that is not hidden', () => {
    expect(visibleType(['economy', 'military'], new Set())).toBe('economy')
    expect(visibleType(['economy', 'military'], new Set(['economy']))).toBe('military')
    expect(visibleType(['economy'], new Set(['economy']))).toBeUndefined()
    expect(EVENT_COLORS.military).toBe('#ff1e00')
  })
})

describe('the entries at a date', () => {
  const late = { from: '1664-05-05', to: '1669' }
  const early = { from: '1650', to: '1659' }
  const middle = { from: '1660', to: '1665-03' }

  it.each([
    ['1650', [early]],
    ['1660', [middle, late]],
    ['1666', [late]],
    ['1670', []],
    ['1640', []],
  ])('at %s are those that overlap the step, in date order', (date, expected) =>
    expect(entriesAt([late, early, middle], periodAt(date))).toEqual(expected),
  )
})

describe('the step of a date', () => {
  it.each([
    ['1648', '1640'],
    ['1650', '1650'],
    ['1659-12-31', '1650'],
    ['1430', '1425'],
    ['0380', '0375'],
    ['-0720', '-0750'],
    ['-9500', '-10000'],
    ['1993-02', '1993'],
    ['-12000', '-10000'], // Older than the first era.
  ])('%s is %s', (date, step) => expect(stepOf(date)).toBe(step))
})

describe('the step beside a date', () => {
  const YEAR = 2026

  it.each([
    ['-10000', '-9000'],
    ['-0750', '-0650'],
    ['0375', '0400'],
    ['1500', '1510'],
    ['1800', '1805'],
    ['1991', '1992'],
    ['-0050', '0050'], // There is no year 0, and steps count by the number of the year.
    // Across the border of an era.
    ['-1000', '-0750'],
    ['0350', '0375'],
    ['1475', '1500'],
    ['1790', '1800'],
    ['1990', '1991'],
  ])('%s and %s are neighbours', (earlier, later) => {
    expect(stepBeside(earlier, 1, YEAR)).toBe(later)
    expect(stepBeside(later, -1, YEAR)).toBe(earlier)
  })

  it('does not exist before the first era and after the current year', () => {
    expect(stepBeside('-10000', -1, YEAR)).toBeUndefined()
    expect(stepBeside('2025', 1, YEAR)).toBe('2026')
    expect(stepBeside('2026', 1, YEAR)).toBeUndefined()
  })

  it('leads through every era and back', () => {
    const walk = (from: string, direction: 1 | -1) => {
      const dates = [from]
      for (let next = stepBeside(from, direction, YEAR); next; ) {
        dates.push(next)
        next = stepBeside(next, direction, YEAR)
      }
      return dates
    }
    const forward = walk('-10000', 1)
    // 10 + 12 + 45 + 30 + 39 steps, and the years from 1991 to 2026.
    expect(forward).toHaveLength(172)
    expect(forward).toEqual(expect.arrayContaining(ERAS.map(({ from }) => from)))
    expect(walk('2026', -1)).toEqual(forward.toReversed())
  })
})
