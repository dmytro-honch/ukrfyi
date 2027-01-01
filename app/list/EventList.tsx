import { useId, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import closeIcon from '../../design/icons/close.svg?raw'
import { formatDate, formatRange } from '../../shared/dates.ts'
import { EVENT_COLORS, isMapOnly } from '../../shared/event-types.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { Icon } from '../Icon.tsx'
import { TYPE_ICONS } from '../type-icons.ts'

interface Props {
  events: EventSummary[]
  language: Language
  isOnePlace: boolean
  isPhone: boolean
  onPick: (id: string) => void
  /** Missing while only the mouse holds the list open. */
  onClose?: () => void
  onMouse: (isOver: boolean) => void
  listRef: Ref<HTMLElement>
}

/** The events of a merged icon. */
export function EventList(props: Props) {
  const { events, language, isOnePlace, isPhone, onPick, onClose, onMouse, listRef } = props
  const { t } = useTranslation()
  const headingId = useId()

  return (
    <section
      className={isPhone ? 'event-list at-bottom' : 'event-list'}
      aria-labelledby={headingId}
      onMouseEnter={() => onMouse(true)}
      onMouseLeave={() => onMouse(false)}
      ref={listRef}
    >
      <header>
        <h2 id={headingId}>
          {t(isOnePlace ? 'eventsInOnePlace' : 'events', { count: events.length })}
        </h2>
        {onClose && (
          <button type="button" aria-label={t('closeList')} onClick={onClose}>
            <Icon svg={closeIcon} />
          </button>
        )}
      </header>
      <ul>
        {events.map((event) => (
          <li key={event.id}>
            {isMapOnly(event.types) ? (
              <div className="row map-only">
                <Row event={event} language={language} />
              </div>
            ) : (
              <button type="button" className="row" onClick={() => onPick(event.id)}>
                <Row event={event} language={language} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Row({ event, language }: { event: EventSummary; language: Language }) {
  const { title, types } = event
  return (
    <>
      {types.map((type) => (
        <span key={type} className="type" data-type={type} style={{ color: EVENT_COLORS[type] }}>
          {type === 'context' ? <span className="dot" /> : <Icon svg={TYPE_ICONS[type]} />}
        </span>
      ))}
      <span className="name">
        <span>{title}</span>
        <small>
          <Dates event={event} language={language} />
        </small>
      </span>
    </>
  )
}

function Dates({ event: { start, end }, language }: { event: EventSummary; language: Language }) {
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
