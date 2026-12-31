import { Map, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useEffectEvent, useRef, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { usePhone } from '../usePhone.ts'
import { targetAt } from './event-at.ts'
import { eventsOnMap, type EventsOnMap } from './events-on-map.ts'
import { followMouse } from './hover.ts'
import { MAX_ZOOM, MIN_ZOOM } from './merge-events.ts'
import { panIntoView } from './pan-into-view.ts'
import { mapStyle, UKRAINE_BOUNDS } from './style.ts'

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
  const drawn = useRef<EventsOnMap>(null)
  const isPhone = usePhone()
  const pick = useEffectEvent(onPick)
  const covered = useEffectEvent(() => ({
    right: isPhone ? 0 : (panel.current?.offsetWidth ?? 0),
    bottom: isPhone ? (panel.current?.offsetHeight ?? 0) : 0,
  }))

  useEffect(() => {
    const created = new Map({
      container: container.current!,
      style: mapStyle(language),
      bounds: UKRAINE_BOUNDS,
      fitBoundsOptions: { padding: { top: 56, bottom: 48, left: 16, right: 16 } },
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      renderWorldCopies: false,
      dragRotate: false,
      // Names that fade would lag behind the icons while events merge and separate.
      fadeDuration: 0,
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
    const eventsLayer = eventsOnMap(created)
    followMouse(created, eventsLayer)
    created.on('click', ({ point, originalEvent }) => {
      // The second click of a double click only zooms.
      if (originalEvent.detail > 1) return
      const target = targetAt(created, point)
      if (target?.kind === 'merged') eventsLayer.separate(target.ids, covered())
      else if (target && !target.isMapOnly) pick(target.id)
    })
    map.current = created
    drawn.current = eventsLayer
    window.map = created
    return () => created.remove()
  }, [language, t])

  useEffect(() => {
    const maxTypes = isPhone ? 2 : 3
    drawn.current!.show(events, period, { selectedId, maxTypes }).catch(console.error)
  }, [events, period, selectedId, isPhone, language, t])

  const selected = events.find(({ id }) => id === selectedId)
  const [longitude, latitude] = (selected && period && shapeAt(selected, period)?.point) ?? []
  useEffect(() => {
    if (longitude === undefined || latitude === undefined) return
    panIntoView(map.current!, [longitude, latitude], panel.current, unselect.current)
    // The article gets its height when it is ready, and can cover the point only then.
  }, [selectedId, longitude, latitude, articleReady, panel, unselect])

  return <div className="map" ref={container} />
}
