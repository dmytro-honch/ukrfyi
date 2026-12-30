import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { selectedPeriod } from '../shared/eras.ts'
import { overlaps } from '../shared/events-at.ts'
import { EventMap } from './map/EventMap.tsx'
import { useEraEvents } from './useEraEvents.ts'
import type { View } from './view.ts'

export function App({ view: { language, date, era } }: { view: View }) {
  const { t } = useTranslation()
  const { events, failed, retry } = useEraEvents(language, era.id)
  const period = useMemo(() => selectedPeriod(era, date), [era, date])
  const shown = useMemo(() => events.filter((event) => overlaps(event, period)), [events, period])

  return (
    <main>
      <EventMap language={language} events={shown} period={period} />
      <div className="messages">
        {__HAS_TEST_CONTENT__ && <p className="message">{t('testData')}</p>}
        {failed && (
          <div className="message" role="alert">
            <p>{t('eraError')}</p>
            <button type="button" onClick={retry}>
              {t('retry')}
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
