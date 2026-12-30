import { kinks } from '@turf/kinks'
import { z } from 'zod'
import { endOf, isDate, startOf } from './dates.ts'
import { EVENT_TYPES } from './event-types.ts'
import { LANGUAGES } from './languages.ts'

/**
 * The event file format and its validation rules.
 * The format is described in the E01 epic design, section "Event file".
 */

const text = z.string().trim().min(1, 'text is empty')
const localizedText = z.strictObject(
  { uk: text, en: text, pl: text } satisfies Record<(typeof LANGUAGES)[number], typeof text>,
  {
    error: (issue) =>
      issue.code === 'invalid_type'
        ? `text is needed in every language: ${LANGUAGES.join(', ')}`
        : undefined,
  },
)

const date = z.string().refine(isDate, {
  error: 'date is not YYYY, YYYY-MM or YYYY-MM-DD, or does not exist',
  // The rules that compare dates cannot run on a broken one.
  abort: true,
})
const approximateDate = z.strictObject({ date, approximate: z.boolean().optional() })

const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])

type Ring = z.infer<typeof position>[]

const isClosed = (ring: Ring) => {
  const [first, last] = [ring[0], ring.at(-1)]
  return first?.[0] === last?.[0] && first?.[1] === last?.[1]
}

const hasSurface = (ring: Ring) => {
  const doubled = ring.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length]!
    return sum + x * nextY - nextX * y
  }, 0)
  return Math.abs(doubled) > 1e-12
}

const isInside = ([x, y]: Ring[number], ring: Ring) =>
  ring.reduce((inside, [x1, y1], index) => {
    const [x2, y2] = ring[(index + 1) % ring.length]!
    const crosses = y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1
    return crosses ? !inside : inside
  }, false)

/** Every ring after the first is a hole: inside the first ring and outside the other holes. */
const hasOnlyHoles = ([outline, ...holes]: Ring[]) =>
  holes.every(
    (hole) =>
      hole.some((corner) => isInside(corner, outline!)) &&
      holes.every((other) => other === hole || !hole.some((corner) => isInside(corner, other))),
  )

const area = z
  .strictObject({
    type: z.literal('Polygon'),
    coordinates: z.array(z.array(position).min(4)).min(1),
  })
  .refine(
    (polygon) =>
      polygon.coordinates.every((ring) => isClosed(ring) && hasSurface(ring)) &&
      kinks(polygon).features.length === 0 &&
      hasOnlyHoles(polygon.coordinates),
    'area is not a valid polygon: a ring is open, flat, crosses a line, or is not a hole in the first',
  )

const shape = z
  .strictObject({
    from: date,
    point: position,
    area: area.optional(),
    softness: z.int().min(0).max(4).optional(),
  })
  .refine((value) => value.area === undefined || value.softness !== undefined, {
    path: ['softness'],
    error: 'an area needs a softness from 0 to 4',
  })

const entry = z.strictObject({ from: date, to: date, text: localizedText })

const image = z.strictObject({
  file: text,
  caption: localizedText,
  author: text,
  source: text,
  license: text,
})

export const eventSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ID is not a lowercase Latin slug'),
    types: z
      .array(z.enum(EVENT_TYPES))
      .min(1, 'types is empty')
      .refine((types) => new Set(types).size === types.length, 'a type is repeated'),
    start: approximateDate,
    end: approximateDate.optional(),
    title: localizedText,
    description: localizedText.optional(),
    shapes: z.array(shape).min(1, 'the event has no shape'),
    entries: z.array(entry),
    images: z.array(image),
    sources: z.array(text),
  })
  .superRefine((event, context) => {
    const report = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message })

    for (const type of ['state', 'context'] as const) {
      if (event.types.includes(type) && event.types.length > 1) {
        report(['types'], `${type} stands next to another type`)
      }
    }

    if (event.types.includes('context')) {
      if (event.description || event.entries.length > 0 || event.images.length > 0) {
        report([], 'a context event has article content')
      }
    } else if (!event.description) {
      report(['description'], 'the event has no description')
    }

    const start = startOf(event.start.date)
    const end = event.end ? endOf(event.end.date) : Infinity
    if (end <= start) report(['end'], 'the end is before the start')

    if (event.shapes[0] && startOf(event.shapes[0].from) !== start) {
      report(['shapes', 0, 'from'], "the first shape does not start on the event's start date")
    }
    event.shapes.forEach(({ from }, index) => {
      if (startOf(from) < start || startOf(from) >= end) {
        report(['shapes', index, 'from'], "the shape is outside the event's dates")
      }
    })
    event.entries.forEach(({ from, to }, index) => {
      if (endOf(to) <= startOf(from)) {
        report(['entries', index, 'to'], 'the end is before the start')
      }
      if (startOf(from) < start || endOf(to) > end) {
        report(['entries', index], "the entry is outside the event's dates")
      }
    })
  })

export type EventFile = z.infer<typeof eventSchema>

/** An event as the map, the list and the filters need it, in one language. */
export interface EventSummary extends Pick<EventFile, 'id' | 'types' | 'start' | 'end' | 'shapes'> {
  title: string
}

/** Test content is clearly fake. While there is any, the site shows a notice and is not indexed. */
export const isTestEvent = ({ id }: Pick<EventFile, 'id'>) => id.startsWith('test-')
