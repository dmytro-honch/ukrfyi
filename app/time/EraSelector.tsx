import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import chevronIcon from '../../design/icons/chevron-right.svg?raw'
import { formatDate, formatRange } from '../../shared/dates.ts'
import { ERAS, type Era } from '../../shared/eras.ts'
import type { Language } from '../../shared/languages.ts'
import { Icon } from '../Icon.tsx'

interface Props {
  /** The era of the selected date. Missing while that date is not known yet. */
  era?: Era
  language: Language
  /** A visitor chose another era. */
  onChoose: (era: Era) => void
}

/** The name of the era, and the list to choose another one. */
export function EraSelector({ era, language, onChoose }: Props) {
  const { t } = useTranslation()
  const [isOpen, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const selector = useRef<HTMLButtonElement>(null)
  const listId = useId()

  const close = () => {
    // The focus would be lost together with the list.
    if (root.current!.contains(document.activeElement)) selector.current!.focus()
    setOpen(false)
  }
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // One press closes only this list, not the article or a list of events.
    event.stopImmediatePropagation()
    close()
  })
  const closeOutside = useEffectEvent((event: MouseEvent) => {
    if (root.current!.contains(event.target as Node)) return
    // The click only closes the list. It reaches neither the map nor the article.
    event.stopPropagation()
    event.preventDefault()
    close()
  })
  useEffect(() => {
    if (!isOpen) return
    window.addEventListener('keydown', closeOnEscape, { capture: true })
    window.addEventListener('click', closeOutside, { capture: true })
    return () => {
      window.removeEventListener('keydown', closeOnEscape, { capture: true })
      window.removeEventListener('click', closeOutside, { capture: true })
    }
  }, [isOpen])

  const datesOf = ({ from, to }: Era) =>
    to === undefined
      ? t('ongoing', { from: formatDate(from, language) })
      : formatRange(from, to, language)

  return (
    <div className="era-selector" ref={root}>
      <button
        type="button"
        className="era"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setOpen(!isOpen)}
        ref={selector}
      >
        <span>
          {t('era')}: <b>{era && t(`era-${era.id}`)}</b>
        </span>
        <Icon svg={chevronIcon} />
      </button>
      <ul id={listId} hidden={!isOpen}>
        {ERAS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={item === era}
              onClick={() => {
                close()
                if (item !== era) onChoose(item)
              }}
            >
              <span>{t(`era-${item.id}`)}</span>
              <small>{datesOf(item)}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
