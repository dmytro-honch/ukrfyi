import type { FeatureCollection } from 'geojson'
import type { GeoJSONSource, Map } from 'maplibre-gl'

/**
 * Gives the map new data only after it has drawn the earlier data of the same source. Otherwise an
 * earlier tile that still waits for the font of a name can arrive last and replace a newer one.
 * While data waits, newer data takes its place.
 */
export function sourceUpdates(map: Map) {
  const waiting = new globalThis.Map<string, () => FeatureCollection>()

  map.on('render', () => {
    for (const [id, data] of waiting) {
      const source = map.getSource<GeoJSONSource>(id)
      if (!source || !map.isSourceLoaded(id)) continue
      waiting.delete(id)
      source.setData(data())
    }
  })

  return (source: string, data: () => FeatureCollection) => {
    waiting.set(source, data)
    map.triggerRepaint()
  }
}
