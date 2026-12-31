export const EVENT_TYPES = [
  'science',
  'culture',
  'military',
  'social',
  'economy',
  'people',
  'state',
  'context',
] as const

export type EventType = (typeof EVENT_TYPES)[number]

export const EVENT_COLORS: Record<EventType, string> = {
  science: '#0084ff',
  culture: '#cc00ff',
  military: '#ff1e00',
  social: '#00ff08',
  economy: '#ffbf00',
  people: '#ffffff',
  state: '#00d5c8',
  context: '#9aa4b2',
}

/** The first type of an event that is not hidden. It gives the event its colour (AD-18). */
export const visibleType = (
  types: readonly EventType[],
  hidden: ReadonlySet<EventType>,
): EventType | undefined => types.find((type) => !hidden.has(type))

/** A neighbouring state: only the map shows it, and nobody can select it (AD-4). */
export const isMapOnly = (types: readonly EventType[]) => types.includes('context')

/** A state or a neighbouring state (AD-17). Its name is always on the map. */
export const isState = (types: readonly EventType[]) =>
  types.includes('state') || isMapOnly(types)
