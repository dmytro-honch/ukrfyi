import { area as squareMetres } from '@turf/area'
import { buffer } from '@turf/buffer'
import { simplify } from '@turf/simplify'
import type { Polygon } from 'geojson'
import { isInside, territoriesOf, type Area } from './areas.ts'

/** A part of an area with one opacity. The parts of a territory do not overlap. */
export interface AreaPart {
  geometry: Area
  opacity: number
}

/** The opacity of an area inside its edge. */
export const AREA_OPACITY = 0.55

/**
 * The fade for each softness from 1: its width as a share of the size of the territory, and the
 * number of its steps. With more steps they are harder to see, but steps much thinner than a pixel
 * make the map draw wrong colours at a far zoom.
 */
const FADES = [
  { share: 0.1, steps: 16 },
  { share: 0.26, steps: 30 },
  { share: 0.48, steps: 40 },
  { share: 0.8, steps: 40 },
]
/** How far the outline can move before the fade is drawn, as a share of its width. */
const TOLERANCE = 0.03
const METRES_IN_DEGREE = 111_320

/**
 * Draws the edge of an area by its softness (AD-16): the exact area at 0, a wider fade at each level
 * up to 4. The fade is centred on the exact edge, and is wider for a larger territory.
 */
export function softEdge(area: Area, softness: number): AreaPart[] {
  if (softness === 0) return [{ geometry: area, opacity: AREA_OPACITY }]
  return territoriesOf(area).flatMap((coordinates) =>
    fadedTerritory({ type: 'Polygon', coordinates }, FADES[softness - 1]!),
  )
}

/** Nested rings from the outside in, each less transparent. */
function fadedTerritory(territory: Polygon, { share, steps }: (typeof FADES)[number]): AreaPart[] {
  const width = share * Math.sqrt(squareMetres(territory))
  // The fade hides small details of the outline, and they would take seconds to calculate.
  const outline = simplify(territory, {
    tolerance: (TOLERANCE * width) / METRES_IN_DEGREE,
    highQuality: true,
  })
  const outlines = Array.from({ length: steps }, (_, index) => {
    // The steps are closest together at the exact edge, so the fade is an S-curve.
    const distance = (width / Math.PI) * Math.asin(1 - (2 * index + 1) / steps)
    return buffer(outline, distance, { units: 'meters' })?.geometry
  }).filter((geometry) => geometry !== undefined)

  return outlines.map((outer, index) => ({
    geometry: between(outer, outlines[index + 1]),
    opacity: (AREA_OPACITY * (index + 1)) / steps,
  }))
}

/** The part of an area outside a smaller one that lies completely inside it. */
function between(outer: Area, inner: Area | undefined): Area {
  if (!inner) return outer
  // Their lines never cross, so each ring in turn, from the outside in, starts or ends the part.
  const rings = [...territoriesOf(outer), ...territoriesOf(inner)].flat()
  const around = rings.map((ring) =>
    rings.filter((other) => other !== ring && isInside(ring[0]!, other)),
  )
  const coordinates = rings.flatMap((outline, index) => {
    const depth = around[index]!.length
    if (depth % 2 === 1) return []
    const holes = rings.filter(
      (_, hole) => around[hole]!.length === depth + 1 && around[hole]!.includes(outline),
    )
    return [[outline, ...holes]]
  })
  return { type: 'MultiPolygon', coordinates }
}
