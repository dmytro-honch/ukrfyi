import { describe, expect, it } from 'vitest'
import { endOf, isDate, startOf } from '../../shared/dates.ts'

describe('date format', () => {
  it.each(['1650', '0375', '-0750', '-10000', '1650-01', '1650-12-31', '2024-02-29', '1500-02-29'])(
    'accepts %s',
    (text) => expect(isDate(text)).toBe(true),
  )

  it.each([
    ['a short year', '750'],
    ['a zero before a five-digit year', '01650'],
    ['a plus sign', '+1650'],
    ['spaces', ' 1650'],
    ['another number format', '1.65e3'],
    ['year 0', '0000'],
    ['year 0 BCE', '-0000'],
    ['month 0', '1650-00'],
    ['month 13', '1650-13'],
    ['a one-digit month', '1650-1'],
    ['day 0', '1650-01-00'],
    ['31 April', '1650-04-31'],
    ['29 February in a common year', '2023-02-29'],
    ['29 February in a Gregorian common century', '1900-02-29'],
    ['a time', '1650-01-01T00:00'],
    ['nothing', ''],
  ])('rejects %s', (_name, text) => expect(isDate(text)).toBe(false))
})

describe('date order', () => {
  it('grows from BCE to CE and through months and days', () => {
    const dates = ['-10000', '-0750', '-0001-12-31', '0001', '1649-12-31', '1650-01-02', '1650-02']
    const moments = dates.map(startOf)
    expect(moments).toEqual(moments.toSorted((a, b) => a - b))
    expect(new Set(moments).size).toBe(dates.length)
  })

  it('ends a date where the next one starts', () => {
    expect(endOf('1650')).toBe(startOf('1651'))
    expect(endOf('1650-12')).toBe(startOf('1651'))
    expect(endOf('1650-12-31')).toBe(startOf('1651'))
    expect(endOf('-0001')).toBe(startOf('0001'))
  })
})
