import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Language } from '../shared/languages.ts'
import en from './locales/en.json'
import pl from './locales/pl.json'
import uk from './locales/uk.json'

const resources = {
  uk: { translation: uk },
  en: { translation: en },
  pl: { translation: pl },
} satisfies Record<Language, unknown>

export const startI18n = (language: Language) =>
  i18next.use(initReactI18next).init({
    resources,
    lng: language,
    interpolation: { escapeValue: false },
  })
