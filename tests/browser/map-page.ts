import type { Page } from '@playwright/test'

/** Waits until the map has drawn everything it can. */
export async function drawn(page: Page, view?: { center: [number, number]; zoom: number }) {
  await page.waitForFunction(() => window.map?.isStyleLoaded() !== undefined)
  await page.evaluate(
    (target) =>
      new Promise<void>((resolve) => {
        if (target) window.map!.jumpTo(target)
        window.map!.once('idle', () => resolve())
        window.map!.triggerRepaint()
      }),
    view,
  )
}

/** The rendered points: event ID to colour. */
export const points = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      window
        .map!.queryRenderedFeatures({ layers: ['event-points'] })
        .map(({ properties }) => [properties.id as string, properties.color as string]),
    ),
  )

/** Where a place of the map is on the screen. */
export const placeOnScreen = (page: Page, place: [number, number]) =>
  page.evaluate((lngLat) => {
    const { x, y } = window.map!.project(lngLat)
    return { x, y }
  }, place)

/** The texts of the labels that are on the screen. */
export const labels = (page: Page, layer: 'cities' | 'countries' | 'state-names') =>
  page.evaluate(
    (id) =>
      window.map!.queryRenderedFeatures({ layers: [id] }).map(({ layer: { layout } }) => {
        const text = (layout as Record<string, unknown>)['text-field']
        return String(text)
      }),
    layer,
  )
