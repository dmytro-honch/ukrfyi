import { eraAt, selectedPeriod, stepBeside, type Direction } from '../../shared/eras.ts'
import type { EventSummary } from '../../shared/event.ts'
import { overlaps } from '../../shared/events-at.ts'

/** What a date button does: it moves to a date, or has a reason not to. */
export type DateMove =
  | { to: string; reason?: undefined }
  | {
      to?: undefined
      reason: 'firstDate' | 'lastDate' | 'beforeEvent' | 'afterEvent' | 'eventNotLoaded'
    }

interface Selection {
  /** The visitor has an event open. The date then stays within it. */
  isSelected: boolean
  /** Missing while the selected event is not loaded. */
  event?: Pick<EventSummary, 'start' | 'end'>
}

export function dateMove(
  date: string | undefined,
  direction: Direction,
  currentYear: number,
  { isSelected, event }: Selection,
): DateMove {
  if (date === undefined) return { reason: 'eventNotLoaded' }
  const to = stepBeside(date, direction, currentYear)
  if (to === undefined) return { reason: direction < 0 ? 'firstDate' : 'lastDate' }
  if (!isSelected) return { to }
  if (!event) return { reason: 'eventNotLoaded' }
  if (overlaps(event, selectedPeriod(eraAt(to)!, to))) return { to }
  return { reason: direction < 0 ? 'beforeEvent' : 'afterEvent' }
}
