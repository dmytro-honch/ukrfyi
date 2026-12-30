export const LANGUAGES = ['uk', 'en', 'pl'] as const

export type Language = (typeof LANGUAGES)[number]

export const DEFAULT_LANGUAGE: Language = 'uk'
