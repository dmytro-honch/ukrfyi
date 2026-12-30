/**
 * Dates are text: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, with a leading minus for BCE.
 * They are compared as moments: whole numbers that grow with time. A moment has no other meaning.
 */

/** A span of time from `from` up to, but not including, `to`. */
export interface Period {
  from: number
  to: number
}

interface DateParts {
  year: number
  month?: number
  day?: number
}

const FORMAT = /^(-?)(\d{4}|[1-9]\d{4,})(?:-(\d{2})(?:-(\d{2}))?)?$/
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
// Every month gets 31 places, so that moments keep the order without a real calendar.
const MONTH_LENGTH = 31
const YEAR_LENGTH = 12 * MONTH_LENGTH

// There is no year 0, so 1 BCE (-1) is followed by 1 CE.
const countedYear = (year: number) => (year < 0 ? year + 1 : year)

function daysIn(year: number, month: number): number {
  if (month !== 2) return DAYS_IN_MONTH[month - 1]!
  const counted = countedYear(year)
  // Dates before the Gregorian calendar stay as the sources give them, so they use Julian leap years.
  const leap = counted % 4 === 0 && (year <= 1582 || counted % 100 !== 0 || counted % 400 === 0)
  return leap ? 29 : 28
}

function parse(text: string): DateParts | undefined {
  const match = FORMAT.exec(text)
  if (!match) return undefined
  const year = Number(match[2]) * (match[1] ? -1 : 1)
  if (Math.abs(year) === 0) return undefined
  if (match[3] === undefined) return { year }
  const month = Number(match[3])
  if (month < 1 || month > 12) return undefined
  if (match[4] === undefined) return { year, month }
  const day = Number(match[4])
  if (day < 1 || day > daysIn(year, month)) return undefined
  return { year, month, day }
}

function parseOrThrow(text: string): DateParts {
  const date = parse(text)
  if (!date) throw new Error(`Not a valid date: ${text}`)
  return date
}

export const isDate = (text: string) => parse(text) !== undefined

export const yearOf = (text: string) => parseOrThrow(text).year

/** The first moment of a year. */
export const startOfYear = (year: number) => countedYear(year) * YEAR_LENGTH

/** The first moment of a date. A date without a day or month means the whole month or year. */
export function startOf(text: string): number {
  const { year, month = 1, day = 1 } = parseOrThrow(text)
  return startOfYear(year) + (month - 1) * MONTH_LENGTH + day - 1
}

/** The first moment after a date. */
export function endOf(text: string): number {
  const { month, day } = parseOrThrow(text)
  const length = month === undefined ? YEAR_LENGTH : day === undefined ? MONTH_LENGTH : 1
  return startOf(text) + length
}
