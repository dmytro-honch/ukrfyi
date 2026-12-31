import type { Map } from 'maplibre-gl'

/** The space around a point that must be free, in pixels. */
const MARGIN = 16

const clamp = (value: number, max: number) => Math.min(Math.max(value, MARGIN), max - MARGIN)

/**
 * Moves the map just enough to show a point that is outside the screen, or under the article or the
 * "Unselect" button. A point that is already visible stays where it is.
 */
export function panIntoView(
  map: Map,
  place: [number, number],
  panel: HTMLElement | null,
  unselect: HTMLElement | null,
) {
  const frame = map.getContainer().getBoundingClientRect()
  const start = map.project(place)
  let x = clamp(start.x, frame.width)
  let y = clamp(start.y, frame.height)

  for (const element of [panel, unselect]) {
    if (!element) continue
    const box = element.getBoundingClientRect()
    const [left, right, top, bottom] = [
      box.left - frame.left - MARGIN,
      box.right - frame.left + MARGIN,
      box.top - frame.top - MARGIN,
      box.bottom - frame.top + MARGIN,
    ]
    if (x <= left || x >= right || y <= top || y >= bottom) continue
    // Beside the article of a wide screen the map is free. The rest leaves room only above.
    if (element === panel && box.width < frame.width) x = left
    else y = top
  }
  if (x !== start.x || y !== start.y) map.panBy([start.x - x, start.y - y])
}
