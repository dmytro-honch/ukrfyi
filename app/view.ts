import { useSyncExternalStore } from 'react'
import { isDate } from '../shared/dates.ts'
import { eraAt, selectedPeriod, stepOf } from '../shared/eras.ts'
import type { EventSummary } from '../shared/event.ts'
import { overlaps } from '../shared/events-at.ts'
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '../shared/languages.ts'
import { DEFAULT_DATE } from './config.ts'

/** What the visitor is looking at. The URL holds it, and only this module reads or writes it there. */
export interface View {
  language: Language
  /** Missing only while a link names an event without a date: the event's start is not known yet. */
  date?: string
  /** The selected event, as the address spells it. It can be an unknown one. */
  eventId?: string
}

/** Kept with an address in the browser's history when the visitor picked the event on the site. */
interface HistoryState {
  picked: true
}

const EVENTS_PATH = 'events'

export function parseView(url: URL): View {
  const [segment, section, id] = url.pathname.split('/').filter(Boolean)
  const language = LANGUAGES.find((code) => code === segment) ?? DEFAULT_LANGUAGE
  const eventId = section === EVENTS_PATH ? id : undefined

  const linked = url.searchParams.get('date')
  // A date that is broken or older than the first era counts as no date.
  const date = linked !== null && isDate(linked) && eraAt(linked) ? linked : undefined
  return { language, date: date ?? (eventId ? undefined : DEFAULT_DATE), eventId }
}

/** The address of a view. Other parameters of the current address stay. */
export function viewUrl(view: View, current: URL): URL {
  const url = new URL(current)
  url.pathname = view.eventId
    ? `/${view.language}/${EVENTS_PATH}/${view.eventId}/`
    : `/${view.language}/`
  if (view.date === undefined) url.searchParams.delete('date')
  else url.searchParams.set('date', view.date)
  return url
}

/** The view after a visitor picks an event. The date moves only when the event does not exist at it. */
export function withEvent(view: View, event: Pick<EventSummary, 'id' | 'start' | 'end'>): View {
  const { date } = view
  const exists = date !== undefined && overlaps(event, selectedPeriod(eraAt(date)!, date))
  return { ...view, eventId: event.id, date: exists ? date : stepOf(event.start.date) }
}

let view: View
const listeners = new Set<() => void>()

function show(next: View) {
  view = next
  for (const listener of listeners) listener()
}

const currentUrl = () => new URL(window.location.href)
const wasPicked = () => (window.history.state as HistoryState | null)?.picked === true

/** Writes the view to the current entry of the history, which keeps its state. */
function writeUrl() {
  const current = currentUrl()
  const complete = viewUrl(view, current)
  if (complete.href !== current.href) {
    window.history.replaceState(window.history.state, '', complete)
  }
}

/** Reads the view from the address, writes back what the address left out, and follows the browser's buttons. */
export function openView(): View {
  view = parseView(currentUrl())
  writeUrl()
  window.addEventListener('popstate', () => {
    const next = parseView(currentUrl())
    // Closing an article keeps the date, also with the Back button.
    show(next.eventId ? next : { ...next, date: view.date ?? next.date })
    writeUrl()
  })
  return view
}

export const useView = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => view,
  )

/** Selects an event. The Back button then closes its article. */
export function pickEvent(event: Pick<EventSummary, 'id' | 'start' | 'end'>) {
  const next = withEvent(view, event)
  const url = viewUrl(next, currentUrl())
  const state: HistoryState = { picked: true }
  if (view.eventId && wasPicked()) window.history.replaceState(state, '', url)
  else window.history.pushState(state, '', url)
  show(next)
}

/** Clears the selection and keeps the date. The Back button does not bring the event back. */
export function clearEvent() {
  if (!view.eventId) return
  show({ ...view, eventId: undefined, date: view.date ?? DEFAULT_DATE })
  // The address before the event is the previous one in the history; `popstate` gives it the date.
  if (wasPicked()) window.history.back()
  else writeUrl()
}

export function setDate(date: string) {
  show({ ...view, date })
  writeUrl()
}
