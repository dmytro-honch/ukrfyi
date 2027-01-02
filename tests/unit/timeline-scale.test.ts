import { describe, expect, it } from 'vitest'
import { datesThatFit, endsOf, partOf, placeOf } from '../../app/time/timeline-scale.ts'
import { endOf, startOf } from '../../shared/dates.ts'
import { ERAS } from '../../shared/eras.ts'

const YEAR = 2030
const ends = (id: string) => endsOf(ERAS.find((era) => era.id === id)!, YEAR)
const dates = (id: string, width: number) =>
  datesThatFit(ERAS.find((era) => era.id === id)!, ends(id), width, 'uk')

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

  it.each([
    ['inside the era', '1575', '1724', { from: 0.25, to: 0.75 }],
    ['from an earlier era', '1480', '1574', { from: 0, to: 0.25 }],
    ['to a later era', '1725', undefined, { from: 0.75, to: 1 }],
    ['before the era', '1400', '1499', undefined],
    ['after the era', '1801', '1900', undefined],
  ])('shows the part of an event %s', (_what, from, to, part) =>
    expect(
      partOf({ from: startOf(from), to: to ? endOf(to) : Infinity }, ends('early-modern')),
    ).toEqual(part),
  )

  it.each(['2030', '2030-03-15'])('shows an event that starts in the current year: %s', (from) =>
    expect(partOf({ from: startOf(from), to: Infinity }, ends('contemporary'))).toEqual({
      from: 1,
      to: 1,
    }))
})

describe('the other dates', () => {
  it('are round years where the steps allow it', () => {
    expect(dates('medieval', 768)).toEqual(
      ['0500', '0600', '0700', '0800', '0900', '1000', '1100', '1200', '1300', '1400'],
    )
    expect(dates('contemporary', 768)).toEqual(['1995', '2000', '2005', '2010', '2015', '2020', '2025'])
  })

  it('count from the start of the Ancient era, where no step is round', () =>
    expect(dates('ancient', 360)).toEqual(['-0250']))

  it('are fewer on a narrow screen, down to none', () => {
    expect(dates('early-modern', 1440).length).toBeGreaterThan(dates('early-modern', 360).length)
    expect(dates('early-modern', 360)).not.toHaveLength(0)
    expect(dates('early-modern', 60)).toEqual([])
  })
})
