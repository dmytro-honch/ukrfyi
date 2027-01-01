/** How long the list stays after the mouse left the icon, so that the mouse can reach the list. */
const GRACE = 300

/** Decides which list of events the mouse opens. `show` gets the events of the list, or nothing to hide it. */
export function hoverList(show: (ids: string[] | undefined) => void) {
  const keyOf = (ids: string[] | undefined) => ids?.join(' ')
  let under: string | undefined
  let shown: string | undefined
  /** The visitor closed the list of this icon, and the mouse has not left the icon since. */
  let dismissed: string | undefined
  let isOverList = false
  let timer: number | undefined

  const stay = () => {
    clearTimeout(timer)
    timer = undefined
  }
  const hide = () => {
    stay()
    isOverList = false
    if (shown === undefined) return
    shown = undefined
    show(undefined)
  }
  const leave = () => {
    if (shown !== undefined && !isOverList) timer ??= window.setTimeout(hide, GRACE)
  }

  return {
    /** The events of the merged icon under the mouse, if they are in one place. */
    overIcon(ids: string[] | undefined) {
      under = keyOf(ids)
      if (under !== dismissed) dismissed = undefined
      if (under === undefined || under === dismissed) return leave()
      stay()
      if (under === shown) return
      shown = under
      show(ids)
    },
    overList(isOver: boolean) {
      isOverList = isOver
      if (isOver) stay()
      else leave()
    },
    /** Hides the list because the map no longer has its icon. */
    hide,
    /** Hides the list because the visitor closed it. It stays hidden until the mouse leaves the icon. */
    dismiss() {
      hide()
      dismissed = under
    },
  }
}
