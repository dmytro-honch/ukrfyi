import { area as squareMetres } from '@turf/area'
import type { Feature, FeatureCollection, Point } from 'geojson'
import { AREA_COLORS, type Area } from '../../shared/areas.ts'
import { startOf, type Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import {
  EVENT_COLORS,
  isMapOnly,
  isState,
  visibleType,
  type EventType,
} from '../../shared/event-types.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { softEdge, type AreaPart } from '../../shared/soft-edge.ts'
import { measureName, NAME_SIZE } from './measure-names.ts'
import { shapeOf, type IconShape, type MapEvent, type MapIcon } from './merge-events.ts'

// Filters do not exist yet, so no type is hidden.
const HIDDEN_TYPES: ReadonlySet<EventType> = new Set()

/** What the map knows about a point. */
export interface PointProperties extends IconShape {
  id: string
  title: string
  color: string
  isMapOnly: boolean
  image: string
}

/** A merged icon. A map feature cannot hold a list, so the IDs stand in one text. */
export interface MergedProperties extends IconShape {
  ids: string
  image: string
}

interface NameProperties {
  name: string
  anchor: 'top' | 'bottom' | 'left' | 'right'
  /** From the point to the name, as a share of the size of the name. */
  offset: [number, number]
}

export interface AreaProperties {
  id: string
  title: string
  color: string
  isMapOnly: boolean
  opacity: number
  /** The size of the exact area in square metres. */
  size: number
  hasBorder: boolean
}

type Shape = EventSummary['shapes'][number]

/** Soft edges take time to calculate, so each shape gets them once. */
const softEdges = new WeakMap<Shape, AreaPart[]>()

function softEdgeOf(shape: Shape, area: Area) {
  const parts = softEdges.get(shape) ?? softEdge(area, shape.softness!)
  softEdges.set(shape, parts)
  return parts
}

/** The areas of events in a period. */
export function areaFeatures(events: EventSummary[], period: Period | undefined) {
  const areas: Feature<Area, AreaProperties>[] = []
  for (const { id, title, types, areaColor, shapes } of events) {
    const shape = period && shapeAt({ shapes }, period)
    if (!shape?.area || !areaColor || !visibleType(types, HIDDEN_TYPES)) continue

    const size = squareMetres(shape.area)
    for (const { geometry, opacity } of softEdgeOf(shape, shape.area)) {
      areas.push({
        type: 'Feature',
        properties: {
          id,
          title,
          isMapOnly: isMapOnly(types),
          color: AREA_COLORS[areaColor],
          opacity,
          size,
          hasBorder: shape.softness === 0,
        },
        geometry,
      })
    }
  }

  // A small area stays visible on top of a larger one.
  areas.sort((a, b) => b.properties.size - a.properties.size)
  return collection(areas)
}

/** The events in a period as the function that merges them needs them. */
export const mapEvents = (events: EventSummary[], period: Period | undefined): MapEvent[] =>
  events.flatMap(({ id, title, types, start, shapes }) => {
    const type = visibleType(types, HIDDEN_TYPES)
    const shape = period && shapeAt({ shapes }, period)
    if (!type || !shape) return []
    return {
      id,
      type,
      isState: isState(types),
      isMapOnly: isMapOnly(types),
      point: shape.point,
      areaSize: shape.area ? squareMetres(shape.area) : 0,
      start: startOf(start.date),
      name: measureName(title),
    }
  })

const NAME_ANCHORS = { below: 'top', above: 'bottom', right: 'left', left: 'right' } as const
const NAME_DIRECTIONS = { below: [0, 1], above: [0, -1], right: [1, 0], left: [-1, 0] } as const

/** Points, merged icons and names. They share a source, so that they always change together. */
export function iconFeatures(
  icons: MapIcon[],
  titles: ReadonlyMap<string, string>,
  imageOf: (icon: MapIcon) => string,
) {
  const features: Feature<Point, PointProperties | MergedProperties | NameProperties>[] = []
  for (const icon of icons) {
    const geometry: Point = { type: 'Point', coordinates: icon.point }
    const [first, ...others] = icon.events
    const look = { image: imageOf(icon), ...shapeOf(icon.events, icon.types) }
    const { id, type } = first!
    const properties =
      others.length > 0
        ? { ids: icon.events.map((event) => event.id).join(' '), ...look }
        : {
            id,
            title: titles.get(id)!,
            color: EVENT_COLORS[type],
            isMapOnly: first!.isMapOnly,
            ...look,
          }
    features.push({ type: 'Feature', properties, geometry })

    for (const { lines, side, distance } of icon.names) {
      const [x, y] = NAME_DIRECTIONS[side]
      features.push({
        type: 'Feature',
        properties: {
          name: lines.join('\n'),
          anchor: NAME_ANCHORS[side],
          offset: [(x * distance) / NAME_SIZE, (y * distance) / NAME_SIZE],
        },
        geometry,
      })
    }
  }
  return collection(features)
}

const collection = <F extends Feature>(features: F[]) =>
  ({ type: 'FeatureCollection', features }) satisfies FeatureCollection
