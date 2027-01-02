import type { Map } from 'maplibre-gl'
import { useEffectEvent, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { EventsOnMap } from '../map/events-on-map.ts'

/** From the middle of a merged icon to its list. */
const DISTANCE = 20
/** Between the list and the edge of the map or the article. */
const SPACE = 8

interface Props {
  map: Map
  layer: EventsOnMap
  ids: string[]
  /** The width of the article that covers the right side of the map. */
  covered: () => number
  children: ReactNode
}

/**
 * Holds the list of a merged icon above or below that icon while the map moves.
 * MapLibre's own popup lets a list this wide leave the screen when an article leaves little room.
 */
export function ListPopup({ map, layer, ids, covered, children }: Props) {
  const popup = useRef<HTMLDivElement>(null)
  const coveredWidth = useEffectEvent(covered)

  // Before the browser draws the list: in the corner of the screen it could take a click for a moment.
  useLayoutEffect(() => {
    const element = popup.current!
    const place = () => {
      const point = layer.placeOf(ids)
      if (!point) return
      const { x, y } = map.project(point)
      const { offsetWidth: width, offsetHeight: height } = element
      const right = map.getContainer().clientWidth - coveredWidth() - SPACE - width
      const wanted = x - width / 2
      const inside = Math.max(SPACE, Math.min(wanted, right))
      // The list leaves the screen together with its icon.
      const left = Math.max(x - width, Math.min(inside, x))
      const above = y - DISTANCE - height
      const top = above >= SPACE ? above : y + DISTANCE
      element.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
    }
    place()
    map.on('move', place)
    map.on('resize', place)
    const stop = layer.onChange(place)
    return () => {
      stop()
      map.off('move', place)
      map.off('resize', place)
    }
  }, [map, layer, ids])

  return (
    <div className="event-list-popup" ref={popup}>
      {children}
    </div>
  )
}
