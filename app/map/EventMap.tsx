import { Map, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { Period } from '../../shared/dates.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { shapeAt } from '../../shared/events-at.ts'
import { EventList } from '../list/EventList.tsx'
import { hoverList } from '../list/hover-list.ts'
import { ListPopup } from '../list/ListPopup.tsx'
import { usePhone } from '../usePhone.ts'
import { closeList, openList } from '../view.ts'
import { targetAt, type Target } from './event-at.ts'
import { eventsOnMap, type EventsOnMap } from './events-on-map.ts'
import { followMouse } from './hover.ts'
import { areInOnePlace, MAX_ZOOM, MIN_ZOOM } from './merge-events.ts'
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
  /** The events in the list that the visitor keeps open. */
  list?: string[]
  /** A visitor clicked an event that has an article. */
  onPick: (id: string) => void
  /** What covers the map while an event is selected. */
  panel: RefObject<HTMLElement | null>
  unselect: RefObject<HTMLElement | null>
  /** The date buttons at the bottom of the screen. */
  dateBar: RefObject<HTMLElement | null>
  /** Below the date buttons, at the very bottom. */
  timeline: RefObject<HTMLElement | null>
}

const creditsOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.maplibregl-ctrl-attrib')

export function EventMap(props: Props) {
  const { language, events, period, selectedId, articleReady, list, onPick } = props
  const { panel, unselect, dateBar, timeline } = props
  const { t } = useTranslation()
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map>(null)
  const drawn = useRef<EventsOnMap>(null)
  const isPhone = usePhone()

  // The list that the mouse holds open gives way to the one that the visitor keeps open.
  const [hovered, setHovered] = useState<string[]>()
  const [mouse] = useState(() => hoverList(setHovered))
  const listed = list ?? hovered
  const listPanel = useRef<HTMLElement>(null)
  const dismissList = () => {
    mouse.dismiss()
    closeList()
  }

  const covered = useEffectEvent(() => {
    const lowest = (isPhone && panel.current) || dateBar.current!
    const { bottom } = container.current!.getBoundingClientRect()
    return {
      right: isPhone ? 0 : (panel.current?.offsetWidth ?? 0),
      bottom: bottom - lowest.getBoundingClientRect().top,
    }
  })

  const press = useEffectEvent((target: Target | undefined) => {
    if (!target || !('ids' in target)) {
      if (target && !target.isMapOnly) onPick(target.id)
      dismissList()
      return
    }
    const { kind, ids } = target
    const { canSeparate, separate } = drawn.current!
    const isOpen = list?.join() === ids.join()
    if (kind === 'more' || (!isOpen && !canSeparate(ids))) {
      openList(ids, isPhone)
      return
    }
    // The article that the list hid on a phone has to be there again to be measured.
    flushSync(dismissList)
    separate(ids, covered())
  })

  useEffect(() => {
    const created = new Map({
      container: container.current!,
      style: mapStyle(language),
      bounds: UKRAINE_BOUNDS,
      fitBoundsOptions: { padding: { top: 56, bottom: 102, left: 16, right: 16 } },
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
    followMouse(created, eventsLayer, mouse.overIcon)
    created.on('click', ({ point, originalEvent }) => {
      // The second click of a double click only zooms.
      if (originalEvent.detail > 1) return
      press(targetAt(created, point))
    })
    map.current = created
    drawn.current = eventsLayer
    window.map = created
    return () => created.remove()
  }, [language, t, mouse])

  useEffect(() => {
    const maxTypes = isPhone ? 2 : 3
    const moreText = (number: number) => t('showMore', { number })
    drawn.current!.show(events, period, { selectedId, maxTypes, moreText }).catch(console.error)
  }, [events, period, selectedId, isPhone, language, t])

  const selected = events.find(({ id }) => id === selectedId)
  const [longitude, latitude] = (selected && period && shapeAt(selected, period)?.point) ?? []
  const lastShown = useRef<string>(undefined)
  useEffect(() => {
    if (!selectedId) lastShown.current = undefined
    if (longitude === undefined || latitude === undefined) return
    // The place is unknown while another era loads. When it comes back unchanged, the map stays where it is.
    const shown = [selectedId, longitude, latitude, articleReady].join()
    if (shown === lastShown.current) return
    lastShown.current = shown
    const shownMap = map.current!
    const showPoint = () =>
      panIntoView(shownMap, [longitude, latitude], panel.current, [
        timeline.current,
        creditsOf(container.current!),
        dateBar.current,
        unselect.current,
      ])
    showPoint()
    // The credits are empty until the map loads, and can cover the point only then.
    shownMap.once('load', showPoint)
    return () => {
      shownMap.off('load', showPoint)
    }
    // The article gets its height when it is ready, and can cover the point only then.
  }, [selectedId, longitude, latitude, articleReady, panel, unselect, dateBar, timeline])

  useEffect(() => {
    if (!listed) return
    const layer = drawn.current!
    const closeWithoutIcon = () => {
      if (layer.placeOf(listed)) return
      mouse.hide()
      closeList()
    }
    closeWithoutIcon()
    return layer.onChange(closeWithoutIcon)
  }, [listed, mouse])

  const isListed = listed !== undefined
  useEffect(() => {
    // The browser does not tell that the mouse left a list that is gone.
    if (!isListed) mouse.overList(false)
  }, [isListed, mouse])

  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // One press closes the list and leaves the article open.
    event.stopPropagation()
    dismissList()
  })
  useEffect(() => {
    if (!isListed) return
    window.addEventListener('keydown', closeOnEscape, { capture: true })
    return () => window.removeEventListener('keydown', closeOnEscape, { capture: true })
  }, [isListed])

  const isKept = list !== undefined
  const closeOutside = useEffectEvent(({ target }: MouseEvent) => {
    // The map tells a click from a drag, so it closes the list itself. Another date keeps the list while the map
    // has its icon, and the timeline takes no clicks at all.
    const isInside = [
      listPanel.current,
      dateBar.current,
      timeline.current,
      map.current!.getCanvasContainer(),
    ].some((element) => element?.contains(target as Node))
    if (!isInside) dismissList()
  })
  useEffect(() => {
    if (!isKept) return
    window.addEventListener('click', closeOutside)
    return () => window.removeEventListener('click', closeOutside)
  }, [isKept])

  // The list has another place at phone width, and only there an entry in the browser's history.
  useEffect(
    () => () => {
      mouse.hide()
      closeList()
    },
    [isPhone, mouse],
  )

  useEffect(() => {
    if (!isPhone || !listed) return
    const { style } = container.current!
    const bottomPanel = listPanel.current!
    const makeRoom = () => {
      // The credits stay visible above the list.
      style.setProperty('--list-height', `${bottomPanel.offsetHeight}px`)
      const place = drawn.current!.placeOf(listed)
      if (list && place) {
        panIntoView(map.current!, place, bottomPanel, [creditsOf(container.current!)])
      }
    }
    // The height of the list also changes when the phone turns.
    const observer = new ResizeObserver(makeRoom)
    observer.observe(bottomPanel)
    return () => {
      observer.disconnect()
      style.removeProperty('--list-height')
    }
  }, [isPhone, listed, list])

  const rows = listed?.flatMap((id) => events.find((event) => event.id === id) ?? []) ?? []
  const points = rows.flatMap((event) => {
    const shape = period && shapeAt(event, period)
    return shape ? [shape.point] : []
  })
  const eventList = listed && (
    <EventList
      events={rows}
      language={language}
      isOnePlace={areInOnePlace(points)}
      isPhone={isPhone}
      onPick={(id) => {
        mouse.dismiss()
        onPick(id)
      }}
      onClose={list && dismissList}
      onMouse={mouse.overList}
      listRef={listPanel}
    />
  )

  return (
    <>
      <div className="map" ref={container} />
      {isPhone || !listed ? (
        eventList
      ) : (
        <ListPopup
          key={listed.join()}
          map={map.current!}
          layer={drawn.current!}
          ids={listed}
          covered={() => covered().right}
        >
          {eventList}
        </ListPopup>
      )}
    </>
  )
}
