import { useTranslation } from 'react-i18next'
import { formatRange, type Period } from '../../shared/dates.ts'
import type { EventArticle } from '../../shared/event.ts'
import { entriesAt } from '../../shared/events-at.ts'
import type { Language } from '../../shared/languages.ts'
import { IMAGES_URL } from '../config.ts'
import { ArticleText } from './ArticleText.tsx'

interface Props {
  article: EventArticle
  language: Language
  period: Period
}

/** The entries of the selected date or the general description, then the images and the sources. */
export function ArticleBody({ article, language, period }: Props) {
  const { t } = useTranslation()
  const entries = entriesAt(article.entries, period)

  return (
    <>
      {entries.map(({ from, to, text }, index) => (
        <section key={index}>
          <h3>{formatRange(from, to, language)}</h3>
          <ArticleText>{text}</ArticleText>
        </section>
      ))}
      {entries.length === 0 && <ArticleText>{article.description}</ArticleText>}

      {article.images.map(({ file, caption, author, source, license }) => (
        <figure key={file}>
          <img src={IMAGES_URL + encodeURI(file)} alt={caption} />
          <figcaption>
            <p>{caption}</p>
            <small>{t('imageAuthor', { value: author })}</small>
            <small>{t('imageSource', { value: source })}</small>
            <small>{t('imageLicense', { value: license })}</small>
          </figcaption>
        </figure>
      ))}

      {article.sources.length > 0 && (
        <section>
          <h3>{t('sources')}</h3>
          <ul>
            {article.sources.map((source, index) => (
              <li key={index}>{source}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
