import Markdown, { type Components } from 'react-markdown'

const COMPONENTS: Components = {
  // The title of the article and the dates of its entries are the higher headings.
  h1: 'h4',
  h2: 'h4',
  h3: 'h4',
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
}
// An image inside a text would have no author, source and license.
const NOT_ALLOWED = ['img']

/** Shows Markdown as formatted text. HTML in it stays plain text and never runs. */
export const ArticleText = ({ children }: { children: string }) => (
  <Markdown components={COMPONENTS} disallowedElements={NOT_ALLOWED}>
    {children}
  </Markdown>
)
