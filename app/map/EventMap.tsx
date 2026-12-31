import { Map, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useEffectEvent, useRef, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { pickedAt } from './event-at.ts'
import { eventFeatures } from './event-features.ts'
import { showNameOnHover } from './hover-name.ts'
import { panIntoView } from './pan-into-view.ts'
import { AREAS_SOURCE, mapStyle, POINTS_SOURCE, UKRAINE_BOUNDS } from './style.ts'

setWorkerUrl(workerUrl)

interface Props {
  language: Language
  events: EventSummary[]
  /** Missing while the date of a linked event is not known yet. The map then has no events. */
  period?: Period
  selectedId?: string
  articleReady: boolean
  /** A visitor clicked an event that has an article. */
  onPick: (id: string) => void
  /** What covers the map while an event is selected. */
  panel: RefObject<HTMLElement | null>
  unselect: RefObject<HTMLElement | null>
}

export function EventMap(props: Props) {
  const { language, events, period, selectedId, articleReady, onPick, panel, unselect } = props
  const { t } = useTranslation()
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map>(null)
  const pick = useEffectEvent(onPick)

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
    created.on('click', ({ point, originalEvent }) => {
      // The second click of a double click only zooms.
      if (originalEvent.detail > 1) return
      const id = pickedAt(created, point)
      if (id !== undefined) pick(id)
    })
    map.current = created
    window.map = created
    return () => created.remove()
  }, [language, t])

  useEffect(() => {
    const current = map.current!
    const sources = [POINTS_SOURCE, AREAS_SOURCE]
    // The map gets new events only after it has drawn the earlier ones. Otherwise an earlier tile that
    // still waits for the font of a name can arrive last and replace a newer one.
    const show = () => {
      if (!sources.every((id) => current.getSource(id) && current.isSourceLoaded(id))) return
      current.off('render', show)
      const { points, areas } = eventFeatures(events, period, selectedId)
      current.getSource<GeoJSONSource>(POINTS_SOURCE)!.setData(points)
      current.getSource<GeoJSONSource>(AREAS_SOURCE)!.setData(areas)
    }
    current.on('render', show)
    current.triggerRepaint()
    return () => {
      current.off('render', show)
    }
  }, [events, period, selectedId, language, t])

  const selected = events.find(({ id }) => id === selectedId)
  const [longitude, latitude] = (selected && period && shapeAt(selected, period)?.point) ?? []
  useEffect(() => {
    if (longitude === undefined || latitude === undefined) return
    panIntoView(map.current!, [longitude, latitude], panel.current, unselect.current)
    // The article gets its height when it is ready, and can cover the point only then.
  }, [selectedId, longitude, latitude, articleReady, panel, unselect])

  return <div className="map" ref={container} />
}
