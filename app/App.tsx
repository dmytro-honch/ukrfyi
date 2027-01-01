import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../shared/dates.ts'
import { eraAt, selectedPeriod, stepOf } from '../shared/eras.ts'
import { isMapOnly } from '../shared/event-types.ts'
import type { EventArticle, EventSummary } from '../shared/event.ts'
import { overlaps } from '../shared/events-at.ts'
import { pageTitle } from '../shared/page-title.ts'
import { ArticleBody } from './article/ArticleBody.tsx'
import { ArticlePanel } from './article/ArticlePanel.tsx'
import { LoadError } from './LoadError.tsx'
import { EventMap } from './map/EventMap.tsx'
import { useData } from './useData.ts'
import { clearEvent, pickEvent, setDate, useView } from './view.ts'

const NO_EVENTS: EventSummary[] = []

export function App() {
  const { t } = useTranslation()
  const { language, date, eventId, list } = useView()
  const [unknownEvent, setUnknownEvent] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const unselect = useRef<HTMLButtonElement>(null)

  // Without a date there is no era yet: it comes with the article of the linked event.
  const era = date === undefined ? undefined : eraAt(date)
  const period = useMemo(
    () => (era && date !== undefined ? selectedPeriod(era, date) : undefined),
    [era, date],
  )
  const eraEvents = useData<EventSummary[]>(era && `/data/${language}/eras/${era.id}.json`)
  const article = useData<EventArticle>(eventId && `/data/${language}/events/${eventId}.json`)

  const events = eraEvents.data ?? NO_EVENTS
  const shown = useMemo(
    () =>
      period
        ? events.filter(
            (event) =>
              overlaps(event, period) &&
              (!eventId || event.id === eventId || isMapOnly(event.types)),
          )
        : NO_EVENTS,
    [events, period, eventId],
  )
  const title = article.data?.title ?? events.find(({ id }) => id === eventId)?.title

  useEffect(() => {
    if (article.status === 'missing') {
      setUnknownEvent(true)
      clearEvent()
      return
    }
    // The message belongs to one link: any other event ends it.
    if (eventId) setUnknownEvent(false)
    if (article.data && date === undefined) setDate(stepOf(article.data.start.date))
  }, [eventId, article.status, article.data, date])

  useEffect(() => {
    // The page of an event has its title before the app knows it.
    if (eventId && title === undefined) return
    document.title = pageTitle(t('title'), title)
  }, [eventId, title, t])

  useEffect(() => {
    if (!eventId) return
    const closeOnEscape = ({ key, repeat }: KeyboardEvent) => {
      // A key held down to close the list of events does not close the article too.
      if (key === 'Escape' && !repeat) clearEvent()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [eventId])

  const pick = (id: string) => {
    if (id === eventId) clearEvent()
    else pickEvent(events.find((event) => event.id === id)!)
  }

  return (
    <main className={eventId ? 'reading' : undefined}>
      <EventMap
        language={language}
        events={shown}
        period={period}
        selectedId={eventId}
        articleReady={article.status === 'ready'}
        list={list}
        onPick={pick}
        panel={panel}
        unselect={unselect}
      />
      {eventId && (
        <ArticlePanel
          key={eventId}
          title={title}
          date={date && formatDate(date, language)}
          loading={article.status === 'loading'}
          onClose={clearEvent}
          panelRef={panel}
          unselectRef={unselect}
        >
          {article.status === 'failed' && (
            <LoadError text={t('articleError')} onRetry={article.retry} />
          )}
          {article.data && period && (
            <ArticleBody article={article.data} language={language} period={period} />
          )}
        </ArticlePanel>
      )}
      <div className="messages">
        {__HAS_TEST_CONTENT__ && <p className="message">{t('testData')}</p>}
        {unknownEvent && !eventId && (
          <p className="message" role="alert">
            {t('unknownEvent')}
          </p>
        )}
        {(eraEvents.status === 'failed' || eraEvents.status === 'missing') && (
          <LoadError text={t('eraError')} onRetry={eraEvents.retry} />
        )}
      </div>
    </main>
  )
}
