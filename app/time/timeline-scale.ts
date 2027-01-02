import { endOf, formatDate, startOf, textOfYear, yearOf, type Period } from '../../shared/dates.ts'
import type { Era } from '../../shared/eras.ts'
import type { Language } from '../../shared/languages.ts'

/** From the edge of the screen to the ends of the line, in pixels. The same as in `styles.css`. */
const LINE_MARGIN = 14
/** From the edge of the screen to the first and last dates. The same as in `styles.css`. */
const DATE_MARGIN = 6
/** The least space between two dates. */
const SPACE = 12
/** Years between two dates that read well. An era uses those that its steps can reach. */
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

/** The part of a span of time that lies on the line, if any. */
export function partOf(span: Period, ends: Ends) {
  // The line ends where the last year starts, but that year still belongs to it.
  if (span.to <= startOf(ends.from) || span.from >= endOf(ends.to)) return undefined
  return { from: placeOf(span.from, ends), to: placeOf(span.to, ends) }
}

/** All steps of an era before its end. */
export function stepsOf({ step }: Era, { from, to }: Ends): string[] {
  const steps: string[] = []
  for (let year = yearOf(from); year < yearOf(to); year += step) steps.push(textOfYear(year))
  return steps
}

/** At least the width of a date in pixels. Measuring it would have to wait for the font. */
const roomFor = (text: string) =>
  [...text].reduce((width, character) => width + (/\d/.test(character) ? 8 : 6), 0)

/** The steps between the ends of an era whose dates fit a screen without touching each other. */
export function datesThatFit(era: Era, ends: Ends, width: number, language: Language): string[] {
  const room = (date: string) => roomFor(formatDate(date, language))
  const line = width - 2 * LINE_MARGIN
  const length = yearOf(ends.to) - yearOf(ends.from)
  const widest = Math.max(room(ends.from), room(ends.to)) + SPACE
  const interval = INTERVALS.find(
    (years) => years % era.step === 0 && (years / length) * line >= widest,
  )
  if (!interval) return []

  const inner = stepsOf(era, ends).slice(1)
  const round = inner.filter((date) => yearOf(date) % interval === 0)
  // The steps of the Ancient era are never round: 750, 650 and so on.
  const dates = round.length
    ? round
    : inner.filter((date) => (yearOf(date) - yearOf(ends.from)) % interval === 0)

  const first = DATE_MARGIN + room(ends.from) + SPACE
  const last = width - DATE_MARGIN - room(ends.to) - SPACE
  return dates.filter((date) => {
    const middle = LINE_MARGIN + placeOf(startOf(date), ends) * line
    return middle - room(date) / 2 >= first && middle + room(date) / 2 <= last
  })
}
