import { isDate } from '../shared/dates.ts'
import { eraAt, type Era } from '../shared/eras.ts'
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '../shared/languages.ts'
import { DEFAULT_DATE } from './config.ts'

/** What the visitor is looking at. The URL holds it, and only this module reads or writes it there. */
export interface View {
  language: Language
  date: string
  era: Era
}

export function parseView(url: URL): View {
  const [segment] = url.pathname.split('/').filter(Boolean)
  const language = LANGUAGES.find((code) => code === segment) ?? DEFAULT_LANGUAGE

  const linked = url.searchParams.get('date')
  // A date that is broken or older than the first era counts as no date.
  const date = linked !== null && isDate(linked) && eraAt(linked) ? linked : DEFAULT_DATE
  return { language, date, era: eraAt(date)! }
}

/** The address of a view. Other parameters of the current address stay. */
export function viewUrl(view: View, current: URL): URL {
  const url = new URL(current)
  url.pathname = `/${view.language}/`
  url.searchParams.set('date', view.date)
  return url
}

/** Reads the view from the address, and writes back what the address left out. */
export function openView(): View {
  const current = new URL(window.location.href)
  const view = parseView(current)
  const complete = viewUrl(view, current)
  if (complete.href !== current.href) window.history.replaceState(null, '', complete)
  return view
}
