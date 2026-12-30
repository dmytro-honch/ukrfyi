import { useEffect, useState } from 'react'
import type { EventSummary } from '../shared/event.ts'
import type { Language } from '../shared/languages.ts'

const NO_EVENTS: EventSummary[] = []

async function loadEra(language: Language, era: string, signal: AbortSignal) {
  const response = await fetch(`/data/${language}/eras/${era}.json`, { signal })
  if (!response.ok) throw new Error(`The era file did not load: ${response.status}`)
  return (await response.json()) as EventSummary[]
}

/** Loads the events of an era. `retry` requests them again after a failure. */
export function useEraEvents(language: Language, era: string) {
  const [attempt, setAttempt] = useState(0)
  const [events, setEvents] = useState(NO_EVENTS)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setEvents(NO_EVENTS)
    setFailed(false)
    loadEra(language, era, controller.signal).then(setEvents, (error: unknown) => {
      if (controller.signal.aborted) return
      console.error(error)
      setFailed(true)
    })
    return () => controller.abort()
  }, [language, era, attempt])

  return { events, failed, retry: () => setAttempt((count) => count + 1) }
}
