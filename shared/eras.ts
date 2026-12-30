import { startOf, startOfYear, yearOf, type Period } from './dates.ts'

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

/**
 * The period a selected date covers: up to the next step of its era.
 * Steps count from the era's start, also when the date lies between two of them.
 */
export function selectedPeriod(era: Era, date: string): Period {
  const first = yearOf(era.from)
  const steps = Math.floor((yearOf(date) - first) / era.step) + 1
  return {
    from: startOf(date),
    to: Math.min(startOfYear(first + steps * era.step), eraPeriod(era).to),
  }
}
