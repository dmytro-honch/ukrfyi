import { area as squareMetres } from '@turf/area'
import type { Feature, FeatureCollection, Point } from 'geojson'
import { AREA_COLORS, type Area } from '../../shared/areas.ts'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import { EVENT_COLORS, isMapOnly, isState, visibleType, type EventType } from '../../shared/event-types.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { softEdge, type AreaPart } from '../../shared/soft-edge.ts'

// Filters do not exist yet, so no type is hidden.
const HIDDEN_TYPES: ReadonlySet<EventType> = new Set()

/** What the map's layers and the hover know about an event. */
export interface EventProperties {
  id: string
  title: string
  color: string
  /** Whether the map shows the name without the mouse. */
  hasName: boolean
  isMapOnly: boolean
}

export interface AreaProperties extends EventProperties {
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

/** The points and the areas of events in a period. The selected event shows its name. */
export function eventFeatures(
  events: EventSummary[],
  period: Period | undefined,
  selectedId?: string,
) {
  const points: Feature<Point, EventProperties>[] = []
  const areas: Feature<Area, AreaProperties>[] = []

  for (const { id, title, types, areaColor, shapes } of events) {
    const type = visibleType(types, HIDDEN_TYPES)
    const shape = period && shapeAt({ shapes }, period)
    if (!type || !shape) continue

    const common = {
      id,
      title,
      hasName: isState(types) || id === selectedId,
      isMapOnly: isMapOnly(types),
    }
    points.push({
      type: 'Feature',
      properties: { ...common, color: EVENT_COLORS[type] },
      geometry: { type: 'Point', coordinates: shape.point },
    })
    if (!shape.area || !areaColor) continue

    const size = squareMetres(shape.area)
    for (const { geometry, opacity } of softEdgeOf(shape, shape.area)) {
      areas.push({
        type: 'Feature',
        properties: {
          ...common,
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
  return { points: collection(points), areas: collection(areas) }
}

const collection = <F extends Feature>(features: F[]) =>
  ({ type: 'FeatureCollection', features }) satisfies FeatureCollection
