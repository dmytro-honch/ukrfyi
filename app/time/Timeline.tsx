import { useSyncExternalStore, type CSSProperties, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { endOf, formatDate, formatRange, startOf } from '../../shared/dates.ts'
import type { Era } from '../../shared/eras.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { datesThatFit, endsOf, partOf, placeOf, stepsOf } from './timeline-scale.ts'

interface Props {
  /** The era and the date are missing while the date of a linked event is not known yet. */
  era?: Era
  date?: string
  language: Language
  /** The selected event, once it is loaded. */
  event?: Pick<EventSummary, 'start' | 'end'>
  timelineRef: Ref<HTMLDivElement>
}

/** The whole era in the width of the screen, with the selected date and event. It only informs (AD-9). */
export function Timeline({ era, date, language, event, timelineRef }: Props) {
  return (
    <div className="timeline" ref={timelineRef}>
      {era && date !== undefined && (
        <Scale era={era} date={date} language={language} event={event} />
      )}
    </div>
  )
}

const useScreenWidth = () =>
  useSyncExternalStore(
    (listener) => {
      window.addEventListener('resize', listener)
      return () => window.removeEventListener('resize', listener)
    },
    () => document.documentElement.clientWidth,
  )

/** Tells the styles where something is on the line. */
const at = (place: number) => ({ '--at': place }) as CSSProperties

interface ScaleProps {
  era: Era
  date: string
  language: Language
  event?: Pick<EventSummary, 'start' | 'end'>
}

function Scale({ era, date, language, event }: ScaleProps) {
  const { t } = useTranslation()
  const width = useScreenWidth()
  const ends = endsOf(era, new Date().getFullYear())
  const place = (text: string) => at(placeOf(startOf(text), ends))
  const span =
    event &&
    partOf(
      { from: startOf(event.start.date), to: event.end ? endOf(event.end.date) : Infinity },
      ends,
    )
  const dates = [ends.from, ...datesThatFit(era, ends, width, language), ends.to]

  return (
    <div
      className="scale"
      role="img"
      aria-label={`${t('timeline')}: ${formatRange(ends.from, ends.to, language)}`}
    >
      {stepsOf(era, ends).map((step) => (
        <i key={step} className="step" style={place(step)} />
      ))}
      {dates.map((text) => (
        <i key={text} className="point" style={place(text)} />
      ))}
      {dates.map((text) => (
        <span key={text} className="other-date" style={place(text)}>
          {formatDate(text, language)}
        </span>
      ))}
      <i className="flag" style={at(0)} />
      <i className="flag until" style={at(1)} />
      {span && (
        <i
          className="span"
          style={{ ...at(span.from), '--length': span.to - span.from } as CSSProperties}
        />
      )}
      <i className="crosshair" style={place(date)} />
      <b style={place(date)}>{formatDate(date, language)}</b>
    </div>
  )
}
