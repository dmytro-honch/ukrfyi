import { Popup, type Map, type Point } from 'maplibre-gl'
import { eventAt, eventsNear } from './event-at.ts'

/** Shows the name of the event under the mouse. The map already shows the names of states and of the selected event. */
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
    const target = pointer && eventAt(eventsNear(map, pointer))
    map.getCanvas().style.cursor = target && !target.isMapOnly ? 'pointer' : ''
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

function titleAt(map: Map, pointer: Point): string | undefined {
  return eventAt(eventsNear(map, pointer).filter(({ hasName }) => !hasName))?.title
}
