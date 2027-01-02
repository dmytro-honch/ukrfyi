import { endOf, formatDate, startOf, textOfYear, yearOf } from '../../shared/dates.ts'
import type { Era } from '../../shared/eras.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'

/** From the edge of the screen to the ends of the line, in pixels. The same as in `styles.css`. */
const LINE_MARGIN = 9
/** A date starts at the left edge of its point, this far from the middle. The same as in `styles.css`. */
const POINT_RADIUS = 4
/** The least space between two dates. */
const SPACE = 12
/** The space that the other dates leave to each other, so that the line stays calm. */
const WIDE_SPACE = 48
/** The least space between two dots. */
const DOT_SPACE = 8
/** Years between two dates or dots that read well. */
const INTERVALS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000]

/** The first and last dates of an era on the timeline. The last era ends at the current year. */
export const endsOf = (era: Era, currentYear: number) => ({
  from: era.from,
  to: era.to ?? textOfYear(currentYear),
})

type Ends = ReturnType<typeof endsOf>

/** Where a moment is on the line: 0 is its start, 1 is its end. Nothing lies outside. */
export function placeOf(moment: number, { from, to }: Ends): number {
  const start = startOf(from)
  return Math.min(Math.max((moment - start) / (startOf(to) - start), 0), 1)
}

/**
 * The part of an event that lies on the line, if any. It goes from the place of its first date to the place of its
 * last one, so an event of a single date has no length.
 */
export function partOf({ start, end }: Pick<EventSummary, 'start' | 'end'>, ends: Ends) {
  const first = startOf(start.date)
  // The line ends where the last year starts, but that year still belongs to it.
  if (first >= endOf(ends.to) || (end && endOf(end.date) <= startOf(ends.from))) return undefined
  // An event can start within the year that its end names.
  const last = end ? Math.max(startOf(end.date), first) : Infinity
  return { from: placeOf(first, ends), to: placeOf(last, ends) }
}

const yearsIn = ({ from, to }: Ends) => yearOf(to) - yearOf(from)

/** The dates from the start of an era to before its end, some years apart. */
function datesEvery(interval: number, { from, to }: Ends): string[] {
  const dates: string[] = []
  for (let year = yearOf(from); year < yearOf(to); year += interval) {
    // There is no year 0.
    if (year !== 0) dates.push(textOfYear(year))
  }
  return dates
}

/** The dots of the line: every step, and equal parts of a step where there is room. */
export function dotsOf({ step }: Era, ends: Ends, width: number): string[] {
  const line = width - 2 * LINE_MARGIN
  const interval = INTERVALS.find(
    (years) => step % years === 0 && (years / yearsIn(ends)) * line >= DOT_SPACE,
  )
  return datesEvery(interval ?? step, ends)
}

/** At least the width of a date in pixels. Measuring it would have to wait for the font. */
const roomFor = (date: string, language: Language) =>
  [...formatDate(date, language)].reduce(
    (width, character) => width + (/\d/.test(character) ? 8 : 6),
    0,
  )

/**
 * The dates under the line, in order: the ends of the era, the selected date, and the steps that fit between them
 * without touching. Near an end the selected date moves aside: `margins` is the room that the ends need.
 */
export function datesThatFit(
  era: Era,
  ends: Ends,
  selected: string,
  width: number,
  language: Language,
) {
  const room = (date: string) => roomFor(date, language)
  const margins = {
    left: LINE_MARGIN - POINT_RADIUS + room(ends.from) + SPACE,
    right: LINE_MARGIN - POINT_RADIUS + room(ends.to) + SPACE,
  }
  const line = width - 2 * LINE_MARGIN
  const leftOf = (date: string) =>
    LINE_MARGIN + placeOf(startOf(date), ends) * line - POINT_RADIUS

  const widest = Math.max(room(ends.from), room(ends.to)) + WIDE_SPACE
  const interval = INTERVALS.find(
    (years) => years % era.step === 0 && (years / yearsIn(ends)) * line >= widest,
  )
  const inner = interval ? datesEvery(era.step, ends).slice(1) : []
  const round = inner.filter((date) => yearOf(date) % interval! === 0)
  // The steps of the Ancient era are never round: 750, 650 and so on.
  const regular = round.length
    ? round
    : inner.filter((date) => (yearOf(date) - yearOf(ends.from)) % interval! === 0)

  const isEnd = selected === ends.from || selected === ends.to
  const selectedLeft = Math.min(
    Math.max(leftOf(selected), margins.left),
    width - margins.right - room(selected),
  )
  const others = regular.filter((date) => {
    const left = leftOf(date)
    const right = left + room(date)
    if (left < margins.left || right > width - margins.right) return false
    return (
      isEnd ||
      right + SPACE <= selectedLeft ||
      left >= selectedLeft + room(selected) + SPACE
    )
  })
  const between = isEnd ? others : [...others, selected].sort((a, b) => startOf(a) - startOf(b))
  return { dates: [ends.from, ...between, ends.to], margins }
}
