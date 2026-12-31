/** The title of a page: of the site, or of an event on it. The build and the app both write it. */
export const pageTitle = (site: string, event?: string) =>
  event === undefined ? site : `${event} — ${site}`
