import { useTranslation } from 'react-i18next'
import { formatDate, formatRange } from '../shared/dates.ts'
import type { EventSummary } from '../shared/event.ts'
import type { Language } from '../shared/languages.ts'

interface Props {
  event: Pick<EventSummary, 'start' | 'end'>
  language: Language
}

/** How long an event lasts, from its first date to its last one. */
export function EventDates({ event: { start, end }, language }: Props) {
  const { t } = useTranslation()
  const text = ({ date, approximate }: EventSummary['start']) => {
    const formatted = formatDate(date, language)
    return approximate ? t('approximate', { date: formatted }) : formatted
  }
  if (!end) return t('ongoing', { from: text(start) })
  if (start.approximate || end.approximate) {
    return start.date === end.date ? text({ ...start, approximate: true }) : `${text(start)} – ${text(end)}`
  }
  return formatRange(start.date, end.date, language)
}
