import { useSyncExternalStore, type CSSProperties, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, formatRange, startOf } from '../../shared/dates.ts'
import type { Era } from '../../shared/eras.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { datesThatFit, dotsOf, endsOf, partOf, placeOf } from './timeline-scale.ts'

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
  const span = event && partOf(event, ends)
  const { dates, margins } = datesThatFit(era, ends, date, width, language)

  return (
    <div
      className="scale"
      role="img"
      aria-label={`${t('timeline')}: ${formatRange(ends.from, ends.to, language)}`}
    >
      {dotsOf(era, ends, width).map((dot) => (
        <i key={dot} className="dot" style={place(dot)} />
      ))}
      {dates.map((text) => (
        // The selected date has the crosshair instead.
        text !== date && <i key={text} className="point" style={place(text)} />
      ))}
      {dates.map((text, index) => {
        const isEnd = index === 0 || index === dates.length - 1
        return (
          <span
            key={text}
            className={text === date ? 'date selected' : 'date'}
            style={
              {
                ...place(text),
                '--left': `${isEnd ? 0 : margins.left}px`,
                '--right': `${isEnd ? 0 : margins.right}px`,
              } as CSSProperties
            }
          >
            {formatDate(text, language)}
          </span>
        )
      })}
      <i className="flag" style={at(0)} />
      <i className="flag until" style={at(1)} />
      {span && (
        <i
          className={span.from === span.to ? 'span moment' : 'span'}
          style={{ ...at(span.from), '--length': span.to - span.from } as CSSProperties}
        />
      )}
      <svg className="crosshair" viewBox="-8 -8 16 16" aria-hidden style={place(date)}>
        <circle r="3" />
        {[0, 90, 180, 270].map((angle) => (
          <path key={angle} d="M-2-6 0-8 2-6 1-5H-1Z" transform={`rotate(${angle})`} />
        ))}
        <rect x="-1" y="-1" width="2" height="2" />
      </svg>
    </div>
  )
}
