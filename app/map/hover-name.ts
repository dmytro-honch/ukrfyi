import type { Point as Geometry } from 'geojson'
import { Popup, type Map, type MapGeoJSONFeature, type Point } from 'maplibre-gl'
import type { AreaProperties, EventProperties } from './event-features.ts'
import { AREAS_LAYER, POINTS_LAYER } from './style.ts'

/** Shows the name of the event under the mouse. The names of states are always on the map. */
export function showNameOnHover(map: Map) {
  // A tap also sends mouse events, but a finger cannot leave the event to hide its name.
  if (!window.matchMedia('(hover: hover)').matches) return

  const name = new Popup({
    className: 'event-name',
    closeButton: false,
    closeOnClick: false,
    focusAfterOpen: false,
    offset: 14,
  })
  let pointer: Point | undefined

  const update = () => {
    const title = pointer && titleAt(map, pointer)
    if (title === undefined) name.remove()
    else name.setLngLat(map.unproject(pointer!)).setText(title).addTo(map)
  }

  map.on('mousemove', ({ point }) => {
    pointer = point
    update()
  })
  map.on('mouseout', () => {
    pointer = undefined
    update()
  })
  // The map can also move, or get other events, under a mouse that stands still.
  map.on('idle', update)
}

/** The nearest point wins, then the smallest area. */
function titleAt(map: Map, pointer: Point): string | undefined {
  if (!map.getLayer(POINTS_LAYER)) return undefined
  const features = map
    .queryRenderedFeatures(pointer, { layers: [POINTS_LAYER, AREAS_LAYER] })
    .filter(({ properties }) => !(properties as EventProperties).isState)
  const distance = ({ geometry }: MapGeoJSONFeature) =>
    map.project((geometry as Geometry).coordinates as [number, number]).dist(pointer)
  const size = ({ properties }: MapGeoJSONFeature) => (properties as AreaProperties).size

  const points = features.filter(({ layer }) => layer.id === POINTS_LAYER)
  const nearest =
    points.sort((a, b) => distance(a) - distance(b))[0] ??
    features.sort((a, b) => size(a) - size(b))[0]
  return (nearest?.properties as EventProperties | undefined)?.title
}
