import { describe, expect, it } from 'vitest'
import { datesThatFit, dotsOf, endsOf, partOf, placeOf } from '../../app/time/timeline-scale.ts'
import { startOf } from '../../shared/dates.ts'
import { ERAS } from '../../shared/eras.ts'

const YEAR = 2030
const era = (id: string) => ERAS.find((item) => item.id === id)!
const ends = (id: string) => endsOf(era(id), YEAR)
const dates = (id: string, selected: string, width: number) =>
  datesThatFit(era(id), ends(id), selected, width, 'uk').dates

describe('the scale of the timeline', () => {
  it('ends the last era at the current year, and the others at the next era', () => {
    expect(ends('contemporary')).toEqual({ from: '1991', to: '2030' })
    expect(ends('ancient')).toEqual({ from: '-0750', to: '0375' })
  })

  it('places dates evenly and keeps later ones at the end', () => {
    expect(placeOf(startOf('1500'), ends('early-modern'))).toBe(0)
    expect(placeOf(startOf('1650'), ends('early-modern'))).toBe(0.5)
    expect(placeOf(startOf('1800'), ends('early-modern'))).toBe(1)
    expect(placeOf(startOf('2040'), ends('contemporary'))).toBe(1)
  })

  const event = (start: string, end?: string) => ({
    start: { date: start },
    end: end === undefined ? undefined : { date: end },
  })

  it.each([
    ['from its first date to its last one', '1575', '1725', { from: 0.25, to: 0.75 }],
    ['from an earlier era', '1480', '1575', { from: 0, to: 0.25 }],
    ['that goes on', '1725', undefined, { from: 0.75, to: 1 }],
    ['of a single year without a length', '1650', '1650', { from: 0.5, to: 0.5 }],
    ['that ends in the first year of the era', '1480', '1500', { from: 0, to: 0 }],
    ['before the era', '1400', '1499', undefined],
    ['after the era', '1801', '1900', undefined],
  ])('shows an event %s', (_what, start, end, part) =>
    expect(partOf(event(start, end), ends('early-modern'))).toEqual(part),
  )

  it('shows an event that starts within the year of its end without a length', () => {
    const part = partOf(event('1650-06', '1650'), ends('early-modern'))!
    expect(part.from).toBeGreaterThan(0.5)
    expect(part.to).toBe(part.from)
  })

  it.each(['2030', '2030-03-15'])('shows an event that starts in the current year: %s', (start) =>
    expect(partOf(event(start), ends('contemporary'))).toEqual({ from: 1, to: 1 }))
})

describe('the dots of the line', () => {
  const dots = (id: string, width: number) => dotsOf(era(id), ends(id), width)

  it('divide a step evenly where there is room', () => {
    expect(dots('prehistoric', 1440).slice(0, 3)).toEqual(['-10000', '-9900', '-9800'])
    expect(dots('prehistoric', 360).slice(0, 3)).toEqual(['-10000', '-9500', '-9000'])
  })

  it('skip the year 0, which does not exist', () => {
    const years = dots('ancient', 1440)
    expect(years).toContain('-0010')
    expect(years).toContain('0010')
    expect(years).not.toContain('0000')
  })

  it('have every step also where they stand close', () =>
    expect(dots('medieval', 360)).toHaveLength(45))
})

describe('the dates under the line', () => {
  it('are round years where the steps allow it', () =>
    expect(dates('medieval', '0375', 768)).toEqual(
      ['0375', '0600', '0800', '1000', '1200', '1500'],
    ))

  it('count from the start of the Ancient era, where no step is round', () =>
    expect(dates('ancient', '-0750', 1440)).toContain('-0550'))

  it('always have the selected date, and leave out those it would touch', () => {
    expect(dates('early-modern', '1700', 768)).toEqual(['1500', '1550', '1600', '1650', '1700', '1750', '1800'])
    expect(dates('early-modern', '1690', 768)).toEqual(['1500', '1550', '1600', '1650', '1690', '1750', '1800'])
  })

  it('keep both ends beside the selected date', () => {
    expect(dates('early-modern', '1510', 360).slice(0, 2)).toEqual(['1500', '1510'])
    expect(dates('early-modern', '1790', 360).slice(-2)).toEqual(['1790', '1800'])
    expect(dates('early-modern', '1500', 60)).toEqual(['1500', '1800'])
  })
})
