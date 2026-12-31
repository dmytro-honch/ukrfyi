import { useTranslation } from 'react-i18next'

/** Says that something did not load, with a button to request it again. */
export function LoadError({ text, onRetry }: { text: string; onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="message" role="alert">
      <p>{text}</p>
      <button type="button" onClick={onRetry}>
        {t('retry')}
      </button>
    </div>
  )
}
