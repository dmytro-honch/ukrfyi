import type { Map } from 'maplibre-gl'

declare global {
  /** Set at build time: whether the content has any test event. */
  const __HAS_TEST_CONTENT__: boolean

  interface Window {
    /** The map on the page, for browser tests and the console. */
    map?: Map
  }
}
