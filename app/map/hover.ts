import { Popup, type Map, type Point } from 'maplibre-gl'
import type { EventsOnMap } from './events-on-map.ts'
import { targetAt } from './event-at.ts'

/**
 * Shows the name of the event under the mouse, unless the map already shows it beside its point,
 * and highlights the area of the point under the mouse. `onPlace` gets the events of the merged icon
 * under the mouse when they are all in one place.
 */
export function followMouse(
  map: Map,
  events: EventsOnMap,
  onPlace: (ids: string[] | undefined) => void,
) {
  // A tap also sends mouse events, but a finger cannot leave the event to end them.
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
    const target = pointer && targetAt(map, pointer)
    events.highlight(target?.kind === 'point' ? target.id : undefined)
    onPlace(
      target?.kind === 'merged' && !events.canSeparate(target.ids) ? target.ids : undefined,
    )
    const canClick = target && ('ids' in target || !target.isMapOnly)
    map.getCanvas().style.cursor = canClick ? 'pointer' : ''

    // An area with a name does not hide the name of another area under it.
    const named = pointer && targetAt(map, pointer, ({ id }) => !events.hasName(id))
    if (!named || 'ids' in named || events.hasName(named.id)) name.remove()
    else name.setLngLat(map.unproject(pointer!)).setText(named.title).addTo(map)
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
