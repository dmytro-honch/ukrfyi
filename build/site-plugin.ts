import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HtmlTagDescriptor, Plugin } from 'vite'
import { isTestEvent } from '../shared/event.ts'
import { DEFAULT_LANGUAGE, LANGUAGES } from '../shared/languages.ts'
import { dataFiles, eventsWithArticle, readValidEvents } from './content.ts'
import { localizedPage } from './pages.ts'

const languageOf = (path: string) =>
  LANGUAGES.find((language) => path.startsWith(`/${language}/`)) ?? DEFAULT_LANGUAGE

/** GitHub Pages serves this page at every address without a file, such as that of an unknown event. */
const NOT_FOUND_PAGE = '404.html'

/** Adds the content to the site: the data files, a page for each language, and a page for each event. */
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
      return { html: server ? localizedPage(html, languageOf(originalUrl ?? '/')) : html, tags }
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

    // Like GitHub Pages, the preview answers with the page for missing files.
    configurePreviewServer({ middlewares, config }) {
      const root = join(config.root, config.build.outDir)
      return () => {
        middlewares.use((request, response, next) => {
          const path = (request.url ?? '').split('?')[0]!
          if (existsSync(join(root, path))) return next()
          response.statusCode = 404
          response.setHeader('Content-Type', 'text/html')
          response.end(readFileSync(join(root, NOT_FOUND_PAGE)))
        })
      }
    },

    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const events = readValidEvents()
        const emit = (fileName: string, source: string) =>
          this.emitFile({ type: 'asset', fileName, source })
        for (const [fileName, source] of dataFiles(events)) emit(fileName, source)

        const page = bundle['index.html']
        if (page?.type !== 'asset') throw new Error('index.html is missing from the bundle')
        const html = String(page.source)
        for (const language of LANGUAGES) {
          emit(`${language}/index.html`, localizedPage(html, language))
          for (const event of eventsWithArticle(events)) {
            emit(
              `${language}/events/${event.id}/index.html`,
              localizedPage(html, language, event),
            )
          }
        }
        emit(NOT_FOUND_PAGE, localizedPage(html, DEFAULT_LANGUAGE))
        page.source = localizedPage(html, DEFAULT_LANGUAGE)
      },
    },
  }
}
