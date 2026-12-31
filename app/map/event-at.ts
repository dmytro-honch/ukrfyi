import type { Point as Geometry } from 'geojson'
import type { Map, Point } from 'maplibre-gl'
import type { AreaProperties, EventProperties } from './event-features.ts'
import { AREAS_LAYER, POINTS_LAYER } from './style.ts'

/** How far from a point a finger can land and still mean it, in pixels. A mouse has to hit the point. */
const FINGER_REACH = 16

interface NearEvent extends EventProperties {
  /** From the place on the screen to the event's point. An area that contains the place has none. */
  distance?: number
  /** The size of an area. */
  size: number
}

/** The points and the areas under a place on the screen. */
export function eventsNear(map: Map, place: Point, reach = 0): NearEvent[] {
  if (!map.getLayer(POINTS_LAYER)) return []
  const { x, y } = place
  const points = map
    .queryRenderedFeatures(
      [
        [x - reach, y - reach],
        [x + reach, y + reach],
      ],
      { layers: [POINTS_LAYER] },
    )
    .map(({ geometry, properties }) => {
      const at = (geometry as Geometry).coordinates as [number, number]
      return {
        ...(properties as EventProperties),
        distance: map.project(at).dist(place),
        size: 0,
      }
    })
  const areas = map
    .queryRenderedFeatures(place, { layers: [AREAS_LAYER] })
    .map(({ properties }) => properties as AreaProperties)
  return [...points, ...areas]
}

/** The nearest point wins, then the smallest area. */
export function eventAt(events: NearEvent[]): NearEvent | undefined {
  const points = events.filter(({ distance }) => distance !== undefined)
  return (
    points.sort((a, b) => a.distance! - b.distance!)[0] ??
    events.toSorted((a, b) => a.size - b.size)[0]
  )
}

/** The ID of the event that a click picks. A map-only event cannot be picked, also when it lies on top. */
export function pickedAt(map: Map, place: Point): string | undefined {
  const reach = window.matchMedia('(pointer: coarse)').matches ? FINGER_REACH : 0
  const event = eventAt(eventsNear(map, place, reach))
  return event?.isMapOnly ? undefined : event?.id
}
