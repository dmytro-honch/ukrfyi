import type { MultiPolygon, Polygon, Position } from 'geojson'

/** One territory, or several separate ones. */
export type Area = Polygon | MultiPolygon

/** The palette for areas. Event files store the name, so a value can change without editing content. */
export const AREA_COLORS = {
  maroon: '#7b252b',
  sand: '#c0af4d',
  mint: '#bcebd1',
  blue: '#7fa3c2',
  violet: '#5d57a4',
  brown: '#a0600b',
} as const

export type AreaColor = keyof typeof AREA_COLORS

export const AREA_COLOR_NAMES = Object.keys(AREA_COLORS) as AreaColor[]

/** The rings of each territory: its outline, then its holes. */
export const territoriesOf = <P extends Position>(
  area: { type: 'Polygon'; coordinates: P[][] } | { type: 'MultiPolygon'; coordinates: P[][][] },
): P[][][] => (area.type === 'Polygon' ? [area.coordinates] : area.coordinates)

/** Whether a point lies inside a closed ring. */
export const isInside = ([x, y]: Position, ring: Position[]) =>
  ring.reduce((inside, [x1, y1], index) => {
    const [x2, y2] = ring[(index + 1) % ring.length]!
    const crosses = y1! > y! !== y2! > y! && x! < ((x2! - x1!) * (y! - y1!)) / (y2! - y1!) + x1!
    return crosses ? !inside : inside
  }, false)
