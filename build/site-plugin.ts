import type { HtmlTagDescriptor, Plugin } from 'vite'
import { isTestEvent } from '../shared/event.ts'
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '../shared/languages.ts'
import en from '../app/locales/en.json' with { type: 'json' }
import pl from '../app/locales/pl.json' with { type: 'json' }
import uk from '../app/locales/uk.json' with { type: 'json' }
import { dataFiles, readValidEvents } from './content.ts'

const TITLES: Record<Language, string> = { uk: uk.title, en: en.title, pl: pl.title }

const localize = (html: string, language: Language) =>
  html.replace('%LANGUAGE%', language).replace('%TITLE%', TITLES[language])

const languageOf = (path: string) =>
  LANGUAGES.find((language) => path.startsWith(`/${language}/`)) ?? DEFAULT_LANGUAGE

/** Adds the content to the site: the data files, and a page for each language. */
export function sitePlugin(): Plugin {
  const hasTestContent = () => readValidEvents().some(isTestEvent)

  return {
    name: 'ukrfyi-site',
    enforce: 'post',

    config: () => ({ define: { __HAS_TEST_CONTENT__: JSON.stringify(hasTestContent()) } }),

    transformIndexHtml(html, { originalUrl, server }) {
      const tags: HtmlTagDescriptor[] = hasTestContent()
        ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }]
        : []
      return { html: server ? localize(html, languageOf(originalUrl ?? '/')) : html, tags }
    },

    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0]!
        if (!path.startsWith('/data/')) return next()
        const body = dataFiles(readValidEvents()).get(path.slice(1))
        if (body === undefined) response.statusCode = 404
        response.setHeader('Content-Type', 'application/json')
        response.end(body)
      })
    },

    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const [fileName, source] of dataFiles(readValidEvents())) {
          this.emitFile({ type: 'asset', fileName, source })
        }

        const page = bundle['index.html']
        if (page?.type !== 'asset') throw new Error('index.html is missing from the bundle')
        const html = String(page.source)
        for (const language of LANGUAGES) {
          this.emitFile({
            type: 'asset',
            fileName: `${language}/index.html`,
            source: localize(html, language),
          })
        }
        page.source = localize(html, DEFAULT_LANGUAGE)
      },
    },
  }
}
