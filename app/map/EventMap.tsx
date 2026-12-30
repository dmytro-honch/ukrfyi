import type { FeatureCollection, Point } from 'geojson'
import { Map, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import { EVENT_COLORS, visibleType, type EventType } from '../../shared/event-types.ts'
import { shapeAt } from '../../shared/events-at.ts'
import type { Language } from '../../shared/languages.ts'
import { EVENTS_SOURCE, mapStyle, UKRAINE_BOUNDS } from './style.ts'

setWorkerUrl(workerUrl)

// Filters do not exist yet, so no type is hidden.
const HIDDEN_TYPES: ReadonlySet<EventType> = new Set()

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
    map.current = created
    window.map = created
    return () => created.remove()
  }, [language, t])

  useEffect(() => {
    const current = map.current!
    const show = () =>
      current.getSource<GeoJSONSource>(EVENTS_SOURCE)!.setData(eventPoints(events, period))
    if (current.getSource(EVENTS_SOURCE)) {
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

function eventPoints(events: EventSummary[], period: Period): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: events.flatMap((event) => {
      const type = visibleType(event.types, HIDDEN_TYPES)
      const shape = shapeAt(event, period)
      if (!type || !shape) return []
      return {
        type: 'Feature',
        properties: { id: event.id, color: EVENT_COLORS[type] },
        geometry: { type: 'Point', coordinates: shape.point },
      }
    }),
  }
}
