import { useSyncExternalStore } from 'react'

/** The same width as in `styles.css`. */
const query = window.matchMedia('(max-width: 767px)')

/** Whether the screen is phone width. */
export const usePhone = () =>
  useSyncExternalStore(
    (listener) => {
      query.addEventListener('change', listener)
      return () => query.removeEventListener('change', listener)
    },
    () => query.matches,
  )
