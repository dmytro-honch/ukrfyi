import type { Point as Geometry } from 'geojson'
import type { Map, Point } from 'maplibre-gl'
import type { AreaProperties, MergedProperties, PointProperties } from './event-features.ts'
import type { IconShape } from './merge-events.ts'
import { AREAS_LAYER, MERGED_LAYER, POINTS_LAYER } from './style.ts'

/** How far from an icon a finger can land and still mean it, in pixels. A mouse has to hit the icon. */
const FINGER_REACH = 6

/** What lies under a place on the screen. */
export type Target =
  | { kind: 'point' | 'area'; id: string; title: string; isMapOnly: boolean }
  | { kind: 'merged'; ids: string[] }

/**
 * The nearest point or merged icon under a place on the screen. The map finds icons by the box around
 * their picture, which is larger than what a visitor sees, so the drawn shape decides.
 */
function iconAt(map: Map, { x, y }: Point, reach: number): Target | undefined {
  const [nearest] = map
    .queryRenderedFeatures(
      [
        [x - reach, y - reach],
        [x + reach, y + reach],
      ],
      { layers: [POINTS_LAYER, MERGED_LAYER] },
    )
    .map(({ geometry, layer, properties }) => {
      const middle = map.project((geometry as Geometry).coordinates as [number, number])
      const { radius, straight } = properties as IconShape
      const across = Math.max(0, Math.abs(middle.x - x) - straight / 2)
      const distance = Math.max(0, Math.hypot(across, middle.y - y) - radius)
      return { layer, properties, distance }
    })
    .filter(({ distance }) => distance <= reach)
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        // Only the selected event can overlap a neighbouring state, and a click has to reach it.
        Number(a.properties.isMapOnly ?? false) - Number(b.properties.isMapOnly ?? false),
    )
  if (!nearest) return undefined
  if (nearest.layer.id === MERGED_LAYER) {
    return { kind: 'merged', ids: (nearest.properties as MergedProperties).ids.split(' ') }
  }
  const { id, title, isMapOnly } = nearest.properties as PointProperties
  return { kind: 'point', id, title, isMapOnly }
}

/** The smallest area under a place on the screen, of those that `counts` accepts. */
function areaAt(
  map: Map,
  place: Point,
  counts: (area: AreaProperties) => boolean = () => true,
): Target | undefined {
  if (!map.getLayer(AREAS_LAYER)) return undefined
  const [smallest] = map
    .queryRenderedFeatures(place, { layers: [AREAS_LAYER] })
    .map(({ properties }) => properties as AreaProperties)
    .filter(counts)
    .sort((a, b) => a.size - b.size)
  return smallest && { kind: 'area', ...smallest }
}

/** The nearest icon wins, then the smallest area. */
export function targetAt(
  map: Map,
  place: Point,
  countsAsArea?: (area: AreaProperties) => boolean,
): Target | undefined {
  if (!map.getLayer(POINTS_LAYER)) return undefined
  const reach = window.matchMedia('(pointer: coarse)').matches ? FINGER_REACH : 0
  return iconAt(map, place, reach) ?? areaAt(map, place, countsAsArea)
}
