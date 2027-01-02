import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { eraAt, selectedPeriod, stepOf, type Era } from '../shared/eras.ts'
import { EVENT_COLORS, isMapOnly, visibleType } from '../shared/event-types.ts'
import type { EventArticle, EventSummary } from '../shared/event.ts'
import { overlaps } from '../shared/events-at.ts'
import { pageTitle } from '../shared/page-title.ts'
import { ArticleBody } from './article/ArticleBody.tsx'
import { ArticlePanel } from './article/ArticlePanel.tsx'
import { EventDates } from './EventDates.tsx'
import { LoadError } from './LoadError.tsx'
import { HIDDEN_TYPES } from './map/event-features.ts'
import { EventMap } from './map/EventMap.tsx'
import { DateButtons } from './time/DateButtons.tsx'
import { EraSelector } from './time/EraSelector.tsx'
import { Timeline } from './time/Timeline.tsx'
import { useData } from './useData.ts'
import { clearEvent, openEra, pickEvent, setDate, useView } from './view.ts'

const NO_EVENTS: EventSummary[] = []

export function App() {
  const { t } = useTranslation()
  const { language, date, eventId, list } = useView()
  /** Why the event of a link does not show. */
  const [linkProblem, setLinkProblem] = useState<'unknownEvent' | 'eventNotAtDate'>()
  const panel = useRef<HTMLElement>(null)
  const unselect = useRef<HTMLButtonElement>(null)
  const dateBar = useRef<HTMLDivElement>(null)
  const timeline = useRef<HTMLDivElement>(null)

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
  // The index of the next era can still load, and the article can be missing after a failure.
  // A link can name a neighbouring state, which nobody can select.
  const selected =
    article.data ?? events.find(({ id, types }) => id === eventId && !isMapOnly(types))
  const title = selected?.title
  const type = selected && visibleType(selected.types, HIDDEN_TYPES)

  useEffect(() => {
    if (article.status === 'missing') {
      setLinkProblem('unknownEvent')
      clearEvent()
      return
    }
    if (article.data && period && !overlaps(article.data, period)) {
      setLinkProblem('eventNotAtDate')
      clearEvent()
      return
    }
    // The message belongs to one link: any other event ends it.
    if (eventId) setLinkProblem(undefined)
    if (article.data && date === undefined) setDate(stepOf(article.data.start.date))
  }, [eventId, article.status, article.data, date, period])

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
    if (id === eventId) return clearEvent()
    // The map can still show an icon of the era that the visitor has just left.
    const event = events.find((item) => item.id === id)
    if (event) pickEvent(event)
  }

  // The message of a link is about the date the visitor leaves.
  const moveTo = (step: string) => {
    setLinkProblem(undefined)
    setDate(step)
  }
  const chooseEra = (chosen: Era) => {
    setLinkProblem(undefined)
    openEra(chosen)
  }

  return (
    <main
      className={eventId ? 'reading' : undefined}
      style={type && ({ '--color-event': EVENT_COLORS[type] } as CSSProperties)}
    >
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
        dateBar={dateBar}
        timeline={timeline}
      />
      {eventId && (
        <ArticlePanel
          key={eventId}
          title={title}
          dates={selected && <EventDates event={selected} language={language} />}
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
        {linkProblem && !eventId && (
          <p className="message" role="alert">
            {t(linkProblem)}
          </p>
        )}
        {(eraEvents.status === 'failed' || eraEvents.status === 'missing') && (
          <LoadError text={t('eraError')} onRetry={eraEvents.retry} />
        )}
      </div>
      <EraSelector era={era} language={language} onChoose={chooseEra} />
      <DateButtons
        date={date}
        language={language}
        isSelected={eventId !== undefined}
        event={selected}
        onMove={moveTo}
        barRef={dateBar}
      />
      <Timeline
        era={era}
        date={date}
        language={language}
        event={selected}
        timelineRef={timeline}
      />
    </main>
  )
}
