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

/** The rendered points: event ID to colour. Merged events are not among them. */
export const points = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      window
        .map!.queryRenderedFeatures({ layers: ['event-points'] })
        .map(({ properties }) => [properties.id as string, properties.color as string]),
    ),
  )

/** The rendered merged icons: the IDs of their events in order, and the name of the picture. */
export const merged = (page: Page) =>
  page.evaluate(() =>
    window
      .map!.queryRenderedFeatures({ layers: ['merged-events'] })
      .map(({ properties }) => ({
        ids: (properties.ids as string).split(' '),
        image: properties.image as string,
      }))
      .sort((a, b) => (a.ids[0]! < b.ids[0]! ? -1 : 1)),
  )

/** The rendered "show N more" texts, with the events of their icons and the distance under them. */
export const showMore = (page: Page) =>
  page.evaluate(() =>
    window
      .map!.queryRenderedFeatures({ layers: ['show-more'] })
      .map(({ properties: { moreOf, text, down } }) => ({
        ids: (moreOf as string).split(' '),
        text: text as string,
        down: down as number,
      })),
  )

/** The IDs of the events on the screen, alone or merged. */
export const eventIds = async (page: Page) =>
  [...Object.keys(await points(page)), ...(await merged(page)).flatMap(({ ids }) => ids)].sort()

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
        return String(text).replaceAll('\n', ' ')
      }),
    layer,
  )
