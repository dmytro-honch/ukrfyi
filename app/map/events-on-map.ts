import type { FeatureCollection } from 'geojson'
import { LngLatBounds, type Map } from 'maplibre-gl'
import type { Area } from '../../shared/areas.ts'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { areaFeatures, iconFeatures, mapEvents } from './event-features.ts'
import { iconImage, moreImage } from './icon-images.ts'
import { loadNamesFont, widthOf } from './measure-names.ts'
import {
  areInOnePlace,
  levelIndex,
  MAX_ZOOM,
  mergeEvents,
  separationZoom,
  type Level,
  type MapEvent,
  type MergeOptions,
} from './merge-events.ts'
import { sourceUpdates } from './source-updates.ts'
import { AREAS_SOURCE, HIGHLIGHT_SOURCE, POINTS_SOURCE } from './style.ts'

/** Free space around the events of a merged icon after a click on it, in pixels. */
const SPACE = 70

export interface ShowOptions extends Omit<MergeOptions, 'moreWidth'> {
  /** "Show N more" in the language of the page. */
  moreText: (count: number) => string
}

export type EventsOnMap = ReturnType<typeof eventsOnMap>

/** Draws the events on the map, and shows for each zoom which of them share an icon. */
export function eventsOnMap(map: Map) {
  const setData = sourceUpdates(map)
  let levels: Level[] = []
  let shownLevel = -1
  let events = new globalThis.Map<string, MapEvent>()
  let titles = new globalThis.Map<string, string>()
  let shapes = new globalThis.Map<string, Area>()
  let named = new Set<string>()
  let highlighted: string | undefined
  let lastRequest = 0
  let moreText: ShowOptions['moreText'] = String
  const listeners = new Set<() => void>()

  const isState = (id: string) => events.get(id)?.isState === true

  const showLevel = () => {
    const index = levelIndex(map.getZoom())
    const level = levels[index]
    if (!level || index === shownLevel) return
    shownLevel = index
    named = new Set(
      level.icons.flatMap(({ events, names }) =>
        // The name of an ordinary event under a merged icon can be far from its area, so the mouse shows it too.
        names.map(({ id }) => id).filter((id) => events.length === 1 || isState(id)),
      ),
    )
    setData(POINTS_SOURCE, () =>
      iconFeatures(
        level.icons,
        titles,
        (icon) => iconImage(map, icon),
        (count) => moreImage(map, moreText(count)),
      ),
    )
    for (const listener of listeners) listener()
  }
  map.on('zoom', showLevel)
  map.on('remove', () => lastRequest++)

  const pointsOf = (ids: string[]) =>
    ids.flatMap((id) => {
      const event = events.get(id)
      return event ? [event.point] : []
    })

  const highlight = (id: string | undefined) => {
    if (id === highlighted) return
    highlighted = id
    const area = id === undefined ? undefined : shapes.get(id)
    setData(HIGHLIGHT_SOURCE, (): FeatureCollection => ({
      type: 'FeatureCollection',
      features: area ? [{ type: 'Feature', properties: { id }, geometry: area }] : [],
    }))
  }

  const draw = (
    summaries: EventSummary[],
    period: Period | undefined,
    options: ShowOptions,
  ) => {
    const shown = mapEvents(summaries, period)
    events = new globalThis.Map(shown.map((event) => [event.id, event]))
    titles = new globalThis.Map(summaries.map(({ id, title }) => [id, title]))
    shapes = new globalThis.Map(
      summaries.flatMap((event) => {
        const area = period && shapeAt(event, period)?.area
        return area ? [[event.id, area]] : []
      }),
    )
    moreText = options.moreText
    levels = mergeEvents(shown, { ...options, moreWidth: widthOf(moreText(shown.length)) })
    shownLevel = -1
    highlight(undefined)
    setData(AREAS_SOURCE, () => areaFeatures(summaries, period))
    showLevel()
  }

  return {
    async show(summaries: EventSummary[], period: Period | undefined, options: ShowOptions) {
      const request = ++lastRequest
      const { isLate, loaded } = await loadNamesFont([
        ...summaries.map(({ title }) => title),
        options.moreText(0),
      ])
      if (request === lastRequest) draw(summaries, period, options)
      if (!isLate) return
      await loaded
      if (request === lastRequest) draw(summaries, period, options)
    },

    /** Whether the map shows the name of an event without the mouse. */
    hasName: (id: string) => named.has(id),

    highlight,

    /** Where the merged icon of exactly these events stands, while the map has it. */
    placeOf: (ids: string[]) =>
      levels[shownLevel]?.icons.find(
        ({ events }) =>
          events.length === ids.length && events.every(({ id }, index) => id === ids[index]),
      )?.point,

    /** Calls a listener when the map gets other icons. Returns a function that ends it. */
    onChange(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /** Whether zooming in on a merged icon is of use. */
    canSeparate: (ids: string[]) => !areInOnePlace(pointsOf(ids)),

    /** Zooms in on the events of a merged icon until they stand apart. `covered` is not visible. */
    separate(ids: string[], covered: { right: number; bottom: number }) {
      const points = pointsOf(ids)
      if (areInOnePlace(points)) return
      const bounds = points.reduce((box, point) => box.extend(point), new LngLatBounds())
      const padding = {
        top: SPACE,
        left: SPACE,
        right: SPACE + covered.right,
        bottom: SPACE + covered.bottom,
      }
      const fit = map.cameraForBounds(bounds, { padding, maxZoom: MAX_ZOOM })?.zoom ?? 0
      map.easeTo({
        center: bounds.getCenter(),
        zoom: Math.max(fit, separationZoom(levels, ids, map.getZoom())),
        offset: [-covered.right / 2, -covered.bottom / 2],
      })
    },
  }
}
