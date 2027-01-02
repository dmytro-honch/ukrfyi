import { startOf, startOfYear, textOfYear, yearOf, type Period } from './dates.ts'

export interface Era {
  id: string
  from: string
  /** The date the next era starts. The last era has none: it lasts to the present. */
  to?: string
  /** Years between two dates on the timeline. */
  step: number
}

export const ERAS: readonly Era[] = [
  { id: 'prehistoric', from: '-10000', to: '-0750', step: 1000 },
  { id: 'ancient', from: '-0750', to: '0375', step: 100 },
  { id: 'medieval', from: '0375', to: '1500', step: 25 },
  { id: 'early-modern', from: '1500', to: '1800', step: 10 },
  { id: 'modern', from: '1800', to: '1991', step: 5 },
  { id: 'contemporary', from: '1991', step: 1 },
]

export const eraPeriod = (era: Era): Period => ({
  from: startOf(era.from),
  to: era.to === undefined ? Infinity : startOf(era.to),
})

/** The era of a date. A date on the border of two eras belongs to the later one. */
export const eraAt = (date: string): Era | undefined =>
  ERAS.findLast((era) => startOf(era.from) <= startOf(date))

/** How many whole steps of an era lie before a date. */
const stepsBefore = (era: Era, date: string) =>
  Math.floor((yearOf(date) - yearOf(era.from)) / era.step)

/** The date of the step that contains a date. Before the first era it is the first step. */
export function stepOf(date: string): string {
  const era = eraAt(date)
  if (!era) return ERAS[0]!.from
  return textOfYear(yearOf(era.from) + stepsBefore(era, date) * era.step)
}

/** Where a date moves in time: -1 is earlier, 1 is later. */
export type Direction = -1 | 1

/**
 * The step beside a date, also across the border of an era.
 * There is none before the first era and after the current year.
 */
export function stepBeside(date: string, direction: Direction, currentYear: number) {
  const era = eraAt(date)
  if (!era) return undefined
  const year = yearOf(stepOf(date)) + direction * era.step
  if (year < yearOf(era.from)) {
    const before = textOfYear(yearOf(era.from) - 1)
    return eraAt(before) && stepOf(before)
  }
  if (era.to !== undefined && year >= yearOf(era.to)) return era.to
  if (direction > 0 && year > currentYear) return undefined
  return textOfYear(year)
}

/**
 * The period a selected date covers: up to the next step of its era.
 * Steps count from the era's start, also when the date lies between two of them.
 */
export function selectedPeriod(era: Era, date: string): Period {
  const next = yearOf(era.from) + (stepsBefore(era, date) + 1) * era.step
  return {
    from: startOf(date),
    to: Math.min(startOfYear(next), eraPeriod(era).to),
  }
}
