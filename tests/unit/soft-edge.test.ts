import type { Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { isInside, territoriesOf, type Area } from '../../shared/areas.ts'
import { AREA_OPACITY, softEdge, type AreaPart } from '../../shared/soft-edge.ts'

const square = (west: number, south: number, size: number): Position[] => [
  [west, south],
  [west + size, south],
  [west + size, south + size],
  [west, south + size],
  [west, south],
]
const territory = (...rings: Position[][]): Area => ({ type: 'Polygon', coordinates: rings })

/** The opacity of every part at a place. */
const opacitiesAt = (parts: AreaPart[], place: Position) =>
  parts
    .filter(({ geometry }) =>
      territoriesOf(geometry).some(
        ([outline, ...holes]) =>
          isInside(place, outline!) && !holes.some((hole) => isInside(place, hole)),
      ),
    )
    .map(({ opacity }) => opacity)

/** The width of the fade across the western edge at a latitude, in degrees. */
function fadeWidth(parts: AreaPart[], latitude: number, from: number, to: number) {
  const step = 0.005
  let width = 0
  for (let x = from; x < to; x += step) {
    const opacity = opacitiesAt(parts, [x, latitude])[0] ?? 0
    if (opacity > 0 && opacity < AREA_OPACITY) width += step
  }
  return width
}

/** A hole around the middle of the territory, open only on a narrow stretch in the south. */
const almostClosedHole: Position[] = [
  [30.4, 50.4],
  [30.98, 50.4],
  [30.98, 50.55],
  [30.55, 50.55],
  [30.55, 51.45],
  [31.45, 51.45],
  [31.45, 50.55],
  [31.02, 50.55],
  [31.02, 50.4],
  [31.6, 50.4],
  [31.6, 51.6],
  [30.4, 51.6],
  [30.4, 50.4],
]

describe('the soft edge', () => {
  const area = territory(square(30, 50, 2))

  it('is the exact area at softness 0', () => {
    expect(softEdge(area, 0)).toEqual([{ geometry: area, opacity: AREA_OPACITY }])
  })

  it('is wider at each level from 1 to 4', () => {
    const widths = [1, 2, 3, 4].map((level) => fadeWidth(softEdge(area, level), 51.003, 28, 31))
    expect(widths[0]).toBeGreaterThan(0)
    expect(widths[1]).toBeGreaterThan(widths[0]! * 1.5)
    expect(widths[2]).toBeGreaterThan(widths[1]! * 1.5)
    expect(widths[3]).toBeGreaterThan(widths[2]! * 1.5)
  })

  it.each([1, 2, 3, 4])('is wider for a larger area at softness %i', (level) => {
    const small = fadeWidth(softEdge(territory(square(30, 50, 0.5)), level), 50.253, 29, 30.25)
    const large = fadeWidth(softEdge(area, level), 51.003, 28, 31)
    expect(small).toBeGreaterThan(0)
    expect(large).toBeGreaterThan(small * 1.5)
  })

  it('is half transparent at the exact edge and full in the middle', () => {
    const parts = softEdge(area, 2)
    expect(opacitiesAt(parts, [30, 51.003])[0]).toBeCloseTo(AREA_OPACITY / 2, 1)
    expect(opacitiesAt(parts, [31, 51.003])).toEqual([AREA_OPACITY])
    expect(opacitiesAt(parts, [28.5, 51.003])).toEqual([])
  })

  it.each([1, 2, 3, 4])('never draws two parts of a territory in one place, softness %i', (level) => {
    // One hole, then a hole that the fade closes next to one that stays open.
    const parts = [
      softEdge(territory(square(30, 50, 2), square(30.6, 50.6, 0.8)), level),
      softEdge(territory(square(30, 50, 2), square(30.3, 50.3, 0.1), square(31, 51, 0.6)), level),
      // The fade closes the narrow way to the middle, which becomes an island in the hole.
      softEdge(territory(square(30, 50, 2), almostClosedHole), level),
    ]
    for (const shape of parts) {
      for (let x = 29.013; x < 33; x += 0.05) {
        for (let y = 49.017; y < 53; y += 0.05) {
          expect(opacitiesAt(shape, [x, y]).length, `${x} ${y}`).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('keeps a hole open and fades it from its own edge', () => {
    const parts = softEdge(territory(square(30, 50, 2), square(30.6, 50.6, 0.8)), 1)
    expect(opacitiesAt(parts, [31.003, 51.003])).toEqual([])
    expect(opacitiesAt(parts, [30.6, 51.003])[0]).toBeCloseTo(AREA_OPACITY / 2, 1)
    expect(opacitiesAt(parts, [30.3, 51.003])).toEqual([AREA_OPACITY])
  })

  it('gives each separate territory a fade of its own size', () => {
    const parts = softEdge(
      { type: 'MultiPolygon', coordinates: [[square(30, 50, 2)], [square(36, 50, 0.5)]] },
      3,
    )
    const large = fadeWidth(parts, 51.003, 28, 31)
    const small = fadeWidth(parts, 50.253, 35, 36.25)
    expect(small).toBeGreaterThan(0)
    expect(large).toBeGreaterThan(small * 1.5)
  })

  it('keeps a narrow territory visible at the softest level', () => {
    const strip = territory([
      [30, 50],
      [34, 50],
      [34, 50.05],
      [30, 50.05],
      [30, 50],
    ])
    expect(opacitiesAt(softEdge(strip, 4), [32, 50.03])[0]).toBeGreaterThan(AREA_OPACITY * 0.4)
  })
})
