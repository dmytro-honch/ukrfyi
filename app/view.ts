import { useSyncExternalStore } from 'react'
import { isDate } from '../shared/dates.ts'
import { eraAt, selectedPeriod, stepOf, type Era } from '../shared/eras.ts'
import type { EventSummary } from '../shared/event.ts'
import { overlaps } from '../shared/events-at.ts'
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '../shared/languages.ts'
import { DEFAULT_DATE } from './config.ts'

/** What the visitor is looking at. The URL holds it, and only this module reads or writes it there. */
export interface View {
  language: Language
  /**
   * Always a step of its era.
   * Missing only while a link names an event without a date: the event's start is not known yet.
   */
  date?: string
  /** The selected event, as the address spells it. It can be an unknown one. */
  eventId?: string
  /** The events in the list that the visitor keeps open. The address does not have them. */
  list?: string[]
}

/** Kept with an address in the browser's history. */
interface HistoryState {
  /** The visitor picked the event on the site. */
  picked?: true
  /** The entry is only there for the Back button to close the list of events. */
  list?: true
}

const EVENTS_PATH = 'events'

export function parseView(url: URL): View {
  const [segment, section, id] = url.pathname.split('/').filter(Boolean)
  const language = LANGUAGES.find((code) => code === segment) ?? DEFAULT_LANGUAGE
  const eventId = section === EVENTS_PATH ? id : undefined

  const linked = url.searchParams.get('date')
  // A date that is broken or older than the first era counts as no date.
  const date = linked !== null && isDate(linked) && eraAt(linked) ? stepOf(linked) : undefined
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
const historyState = () => window.history.state as HistoryState | null
const wasPicked = () => historyState()?.picked === true
const isListEntry = () => historyState()?.list === true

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
    // The Forward button cannot open the list again.
    if (isListEntry()) window.history.back()
    // Closing an article or a list keeps the date, also with the Back button. The address of the entry can have
    // an older one.
    const isOther = next.eventId !== undefined && next.eventId !== view.eventId
    show(isOther ? next : { ...next, date: view.date ?? next.date })
    writeUrl()
  })
  // The page was loaded again while the list was open.
  if (isListEntry()) window.history.back()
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
  const next = { ...withEvent(view, event), list: undefined }
  const url = viewUrl(next, currentUrl())
  const state: HistoryState = { picked: true }
  // Back from the article returns to the map, not to the list.
  if (isListEntry() || (view.eventId && wasPicked())) window.history.replaceState(state, '', url)
  else window.history.pushState(state, '', url)
  show(next)
}

/** Clears the selection and keeps the date. The Back button does not bring the event back. */
export function clearEvent() {
  leaveEvent(view.date ?? DEFAULT_DATE)
}

/** Opens an era at its first date, without an event. */
export function openEra({ from }: Era) {
  if (view.eventId) leaveEvent(from)
  else setDate(from)
}

function leaveEvent(date: string) {
  if (!view.eventId) return
  if (isListEntry()) {
    // The entry of the event is the one before.
    window.addEventListener('popstate', () => leaveEvent(date), { once: true })
    closeList()
    return
  }
  show({ ...view, eventId: undefined, date })
  // The address before the event is the previous one in the history; `popstate` gives it the date.
  if (wasPicked()) window.history.back()
  else writeUrl()
}

/** Keeps the list of some events open. With `backCloses` the browser's Back button closes it. */
export function openList(ids: string[], backCloses: boolean) {
  if (backCloses && !isListEntry()) {
    const state: HistoryState = { ...historyState(), list: true }
    window.history.pushState(state, '')
  }
  show({ ...view, list: ids })
}

export function closeList() {
  if (!view.list) return
  show({ ...view, list: undefined })
  if (isListEntry()) window.history.back()
}

export function setDate(date: string) {
  show({ ...view, date })
  writeUrl()
}
