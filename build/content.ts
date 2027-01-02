import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { eraPeriod, ERAS } from '../shared/eras.ts'
import { eventSchema, type EventArticle, type EventFile, type EventSummary } from '../shared/event.ts'
import { isMapOnly } from '../shared/event-types.ts'
import { overlaps } from '../shared/events-at.ts'
import { LANGUAGES, type Language } from '../shared/languages.ts'

/** The browser tests build the site from their own events. */
const EVENTS_DIR = process.env.EVENTS_DIR ?? join(import.meta.dirname, '../content/events')

export interface Content {
  events: EventFile[]
  /** One line for each broken rule, with the file name. */
  errors: string[]
}

export function readContent(dir = EVENTS_DIR): Content {
  const content: Content = { events: [], errors: [] }
  const fileOfId = new Map<string, string>()

  for (const file of readdirSync(dir).sort()) {
    const errorsBefore = content.errors.length
    const report = (message: string) => content.errors.push(`${file}: ${message}`)
    if (!file.endsWith('.json')) {
      report('not a JSON file')
      continue
    }

    let json: unknown
    try {
      json = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    } catch (error) {
      report(`not valid JSON: ${(error as Error).message}`)
      continue
    }

    const id = (json as { id?: unknown } | null)?.id
    if (typeof id === 'string') {
      if (id !== basename(file, '.json')) report(`id: ID "${id}" differs from the file name`)
      if (fileOfId.has(id)) report(`id: ID "${id}" is already used in ${fileOfId.get(id)}`)
      fileOfId.set(id, file)
    }

    const result = eventSchema.safeParse(json)
    if (!result.success) {
      for (const { path, message } of result.error.issues) {
        report(path.length > 0 ? `${path.join('.')}: ${message}` : message)
      }
    } else if (content.errors.length === errorsBefore) {
      content.events.push(result.data)
    }
  }
  return content
}

/** The events, or an error that lists every broken rule. */
export function readValidEvents(dir = EVENTS_DIR): EventFile[] {
  const { events, errors } = readContent(dir)
  if (errors.length > 0) throw new Error(`Invalid content:\n${errors.join('\n')}`)
  return events
}

/** The events with an article. A map-only event has none, so its link opens like that of an unknown event. */
export const eventsWithArticle = (events: EventFile[]) =>
  events.filter(({ types }) => !isMapOnly(types))

const articleOf = (event: EventFile, language: Language): EventArticle => ({
  title: event.title[language],
  types: event.types,
  start: event.start,
  end: event.end,
  description: event.description![language],
  entries: event.entries.map((entry) => ({ ...entry, text: entry.text[language] })),
  images: event.images.map((image) => ({ ...image, caption: image.caption[language] })),
  sources: event.sources,
})

/** The generated data files by their path on the site. */
export function dataFiles(events: EventFile[]): Map<string, string> {
  const files = new Map<string, string>()
  for (const language of LANGUAGES) {
    for (const era of ERAS) {
      const summaries = events
        .filter((event) => overlaps(event, eraPeriod(era)))
        .map(
          ({ id, types, start, end, title, areaColor, shapes }): EventSummary => ({
            id,
            types,
            start,
            end,
            title: title[language],
            areaColor,
            shapes,
          }),
        )
      files.set(`data/${language}/eras/${era.id}.json`, JSON.stringify(summaries))
    }
    for (const event of eventsWithArticle(events)) {
      files.set(`data/${language}/events/${event.id}.json`, JSON.stringify(articleOf(event, language)))
    }
  }
  return files
}
