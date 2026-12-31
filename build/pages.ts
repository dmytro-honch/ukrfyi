import type { Nodes } from 'mdast'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { toString } from 'mdast-util-to-string'
import type { EventFile } from '../shared/event.ts'
import type { Language } from '../shared/languages.ts'
import { pageTitle } from '../shared/page-title.ts'
import en from '../app/locales/en.json' with { type: 'json' }
import pl from '../app/locales/pl.json' with { type: 'json' }
import uk from '../app/locales/uk.json' with { type: 'json' }

const SITE_TITLES: Record<Language, string> = { uk: uk.title, en: en.title, pl: pl.title }

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => ENTITIES[character]!)

/** Markdown as one line of plain text. Blocks and broken lines become separate words. */
const plainText = (markdown: string) =>
  textOf(fromMarkdown(markdown)).replace(/\s+/g, ' ').trim()

function textOf(node: Nodes): string {
  if (node.type === 'break') return ' '
  if (!('children' in node)) return toString(node)
  const isInline = node.type !== 'root' && node.type !== 'blockquote' && !node.type.startsWith('list')
  return node.children.map(textOf).join(isInline ? '' : ' ')
}

/** Fills the page template for the site, or for one event with its title and description for link previews. */
export function localizedPage(template: string, language: Language, event?: EventFile): string {
  const title = pageTitle(SITE_TITLES[language], event?.title[language])
  const page = template
    .replace('%LANGUAGE%', language)
    .replace('%TITLE%', () => escapeHtml(title))
  if (!event) return page

  const description = escapeHtml(plainText(event.description?.[language] ?? ''))
  const tags = [
    `<meta name="description" content="${description}" />`,
    '<meta property="og:type" content="article" />',
    `<meta property="og:title" content="${escapeHtml(event.title[language])}" />`,
    `<meta property="og:description" content="${description}" />`,
  ]
  return page.replace('</head>', () => `  ${tags.join('\n    ')}\n  </head>`)
}
