import { useId, useState, type ReactNode, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import closeIcon from '../../design/icons/close.svg?raw'
import chevronIcon from '../../design/icons/chevron-right.svg?raw'
import { Icon } from '../Icon.tsx'

interface Props {
  title?: string
  /** How long the event lasts. */
  dates?: ReactNode
  loading: boolean
  onClose: () => void
  panelRef: Ref<HTMLElement>
  unselectRef: Ref<HTMLButtonElement>
  children: ReactNode
}

/**
 * The panel of the article with the button that clears the selection.
 * On a wide screen the panel stands on the right. At phone width it lies at the bottom, collapsed at first;
 * only there the style sheet shows the button that expands it and gives `expanded` a meaning.
 */
export function ArticlePanel(props: Props) {
  const { title, dates, loading, onClose, panelRef, unselectRef, children } = props
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const titleId = useId()
  const textId = useId()

  return (
    <>
      <article
        className={expanded ? 'article expanded' : 'article'}
        aria-labelledby={titleId}
        aria-busy={loading}
        ref={panelRef}
      >
        {/* A tap anywhere on the header works like the button in it. */}
        <header onClick={() => setExpanded(!expanded)}>
          <div className="article-title">
            <h2 id={titleId}>{title}</h2>
            <span>{dates}</span>
          </div>
          <button
            type="button"
            className="fold"
            aria-label={t(expanded ? 'collapse' : 'expand')}
            aria-expanded={expanded}
            aria-controls={textId}
          >
            <Icon svg={chevronIcon} />
          </button>
          <button
            type="button"
            aria-label={t('close')}
            onClick={(event) => {
              event.stopPropagation()
              onClose()
            }}
          >
            <Icon svg={closeIcon} />
          </button>
        </header>
        <div className="article-text" id={textId}>
          {children}
        </div>
      </article>
      <button type="button" className="unselect" onClick={onClose} ref={unselectRef}>
        <Icon svg={closeIcon} />
        {t('unselect')}
      </button>
    </>
  )
}
