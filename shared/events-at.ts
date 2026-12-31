import { endOf, startOf, type Period } from './dates.ts'
import type { EventSummary } from './event.ts'

/** Whether an event overlaps a period. An event without an end continues to the present. */
export const overlaps = ({ start, end }: Pick<EventSummary, 'start' | 'end'>, period: Period) =>
  startOf(start.date) < period.to && (end === undefined || endOf(end.date) > period.from)

/** The latest shape that starts before the period ends. */
export function shapeAt({ shapes }: Pick<EventSummary, 'shapes'>, period: Period) {
  return shapes
    .filter((shape) => startOf(shape.from) < period.to)
    .sort((a, b) => startOf(a.from) - startOf(b.from))
    .at(-1)
}

/** The entries that overlap a period, in date order. */
export const entriesAt = <E extends { from: string; to: string }>(entries: E[], period: Period) =>
  entries
    .filter(({ from, to }) => startOf(from) < period.to && endOf(to) > period.from)
    .sort((a, b) => startOf(a.from) - startOf(b.from) || endOf(a.to) - endOf(b.to))
