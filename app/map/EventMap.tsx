import { Map, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { eventFeatures } from './event-features.ts'
import { showNameOnHover } from './hover-name.ts'
import { AREAS_SOURCE, mapStyle, POINTS_SOURCE, UKRAINE_BOUNDS } from './style.ts'

setWorkerUrl(workerUrl)

interface Props {
  language: Language
  events: EventSummary[]
  period: Period
}

export function EventMap({ language, events, period }: Props) {
  const { t } = useTranslation()
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map>(null)

  useEffect(() => {
    const created = new Map({
      container: container.current!,
      style: mapStyle(language),
      bounds: UKRAINE_BOUNDS,
      fitBoundsOptions: { padding: { top: 56, bottom: 48, left: 16, right: 16 } },
      minZoom: 3,
      maxZoom: 10,
      renderWorldCopies: false,
      dragRotate: false,
      touchPitch: false,
      // The credits stay open: on a phone MapLibre would fold them.
      attributionControl: { compact: false },
      locale: {
        'Map.Title': t('map'),
        'AttributionControl.ToggleAttribution': t('toggleAttribution'),
      },
    })
    created.touchZoomRotate.disableRotation()
    created.keyboard.disableRotation()
    showNameOnHover(created)
    map.current = created
    window.map = created
    return () => created.remove()
  }, [language, t])

  useEffect(() => {
    const current = map.current!
    const show = () => {
      const { points, areas } = eventFeatures(events, period)
      current.getSource<GeoJSONSource>(POINTS_SOURCE)!.setData(points)
      current.getSource<GeoJSONSource>(AREAS_SOURCE)!.setData(areas)
    }
    if (current.getSource(POINTS_SOURCE)) {
      show()
      return
    }
    current.once('style.load', show)
    return () => {
      current.off('style.load', show)
    }
  }, [events, period, language, t])

  return <div className="map" ref={container} />
}
