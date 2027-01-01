import type { EventType } from '../../shared/event-types.ts'

/**
 * Decides which events share one icon at each zoom, and where names stand (AD-19).
 * It works in pixels of the screen, and knows nothing about the map library or the page.
 */

export const MIN_ZOOM = 3
export const MAX_ZOOM = 10
const LEVELS_IN_ZOOM = 4
/** The width of the whole world at zoom 0. */
const WORLD = 512

/** The sizes of the icons in pixels. The function that draws them uses the same values. */
export const ICON = {
  /** The width of a point and the height of a merged icon. */
  size: 32,
  /** The width of a neighbouring state's point. */
  dot: 16,
  /** The parts of a merged icon: its ends, a type icon, the space after it, and a digit. */
  end: 11,
  type: 18,
  gap: 6,
  digit: 9,
}
export const NAME_LINE_HEIGHT = 17
/** Between an icon and its name. */
const NAME_GAP = 3
/** Names count as overlapping a little before they touch. */
const NAME_SPACE = 2
/** How many names can stand under a merged icon. */
const MAX_NAMES = 3

export interface MapEvent {
  id: string
  /** The type that gives the event its colour. */
  type: EventType
  /** A state or a neighbouring state: its name is always on the map. */
  isState: boolean
  isMapOnly: boolean
  /** Longitude and latitude. */
  point: [number, number]
  /** The size of the event's area; 0 without one. */
  areaSize: number
  /** The moment the event starts. */
  start: number
  /** The name as it is drawn. */
  name: { lines: string[]; width: number }
}

type Side = 'below' | 'above' | 'right' | 'left'
const SIDES: Side[] = ['below', 'above', 'right', 'left']

export interface ShownName {
  id: string
  lines: string[]
  side: Side
  /** From the point of the icon to the edge of the name that is nearest to it. */
  distance: number
}

/** A point of one event, or a merged icon of several. */
export interface MapIcon {
  /** States, then neighbouring states, each from the largest area, then other events by start. */
  events: MapEvent[]
  point: [number, number]
  /** The types that a merged icon shows. */
  types: EventType[]
  names: ShownName[]
  /** How far under the point "show N more" stands. Only an icon with more events than names can have it. */
  moreDistance?: number
}

export interface Level {
  zoom: number
  icons: MapIcon[]
}

export interface MergeOptions {
  /** This event stays on its own, and its name takes its place first. */
  selectedId?: string
  /** How many types a merged icon shows. */
  maxTypes: number
  /** The width of "show N more". */
  moreWidth: number
}

interface Group {
  events: MapEvent[]
  /** The middle of the events, as a part of the world's width. */
  x: number
  y: number
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

interface GroupBox extends Box {
  group: Group
}

interface PlacedName extends GroupBox {
  name: ShownName
}

/** The place of "show N more" under a merged icon. */
interface PlacedMore extends GroupBox {
  distance: number
}

const rank = ({ isState, isMapOnly }: MapEvent) => (isMapOnly ? 1 : isState ? 0 : 2)

const inOrder = (a: MapEvent, b: MapEvent) =>
  rank(a) - rank(b) ||
  (a.isState ? b.areaSize - a.areaSize : a.start - b.start) ||
  (a.id < b.id ? -1 : 1)

const toWorld = ([longitude, latitude]: [number, number]) => ({
  x: (longitude + 180) / 360,
  y: (1 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / Math.PI) / 2,
})

const fromWorld = ({ x, y }: Group): [number, number] => [
  x * 360 - 180,
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
]

function groupOf(events: MapEvent[]): Group {
  const places = events.map(({ point }) => toWorld(point))
  const middle = (values: number[]) => values.reduce((sum, value) => sum + value) / values.length
  return {
    events: events.toSorted(inOrder),
    x: middle(places.map(({ x }) => x)),
    y: middle(places.map(({ y }) => y)),
  }
}

/** The different types of the events in their order, up to a limit. */
const typesOf = ({ events }: Group, limit: number) =>
  [...new Set(events.map(({ type }) => type))].slice(0, limit)

export const mergedWidth = (types: number, events: number) =>
  2 * ICON.end + types * (ICON.type + ICON.gap) + String(events).length * ICON.digit

/** Every icon is a circle, or two half circles with a straight part between them. */
export interface IconShape {
  radius: number
  straight: number
}

export function shapeOf(events: MapEvent[], types: EventType[]): IconShape {
  const [first, ...others] = events
  if (others.length === 0) {
    return { radius: (first!.isMapOnly ? ICON.dot : ICON.size) / 2, straight: 0 }
  }
  return {
    radius: ICON.size / 2,
    straight: mergedWidth(types.length, events.length) - ICON.size,
  }
}

const sizeOf = (group: Group, maxTypes: number) => shapeOf(group.events, typesOf(group, maxTypes))

const overlap = (a: Box, b: Box, space = 0) =>
  a.left < b.right + space &&
  b.left < a.right + space &&
  a.top < b.bottom + space &&
  b.top < a.bottom + space

/** Joins every set of groups whose icons overlap. Returns the same array when there is none. */
function joinOverlappingIcons(groups: Group[], scale: number, maxTypes: number): Group[] {
  const icons = groups
    .map((group) => ({ group, ...sizeOf(group, maxTypes), joined: [group] }))
    .sort((a, b) => a.group.x - b.group.x)
  const widest = Math.max(0, ...icons.map(({ radius, straight }) => radius + straight / 2))
  let found = false

  icons.forEach((a, index) => {
    for (const b of icons.slice(index + 1)) {
      const across = (b.group.x - a.group.x) * scale
      if (across >= 2 * widest) break
      const apart = Math.max(0, across - (a.straight + b.straight) / 2)
      const down = (b.group.y - a.group.y) * scale
      if (Math.hypot(apart, down) >= a.radius + b.radius || a.joined === b.joined) continue
      found = true
      a.joined.push(...b.joined)
      const joined = b.joined
      for (const icon of icons) if (icon.joined === joined) icon.joined = a.joined
    }
  })
  if (!found) return groups
  return [...new Set(icons.map(({ joined }) => joined))].map((joined) =>
    joined.length === 1 ? joined[0]! : groupOf(joined.flatMap(({ events }) => events)),
  )
}

/** Places the names of one zoom level. */
class Names {
  readonly placed: PlacedName[] = []
  readonly more = new Map<Group, PlacedMore>()
  private readonly scale: number
  private readonly maxTypes: number
  private readonly moreWidth: number
  private readonly selected: Group | undefined
  private readonly icons: GroupBox[]

  constructor(groups: Group[], selected: Group | undefined, scale: number, options: MergeOptions) {
    const { maxTypes, moreWidth } = options
    this.scale = scale
    this.maxTypes = maxTypes
    this.moreWidth = moreWidth
    this.selected = selected
    this.icons = (selected ? [...groups, selected] : groups).map((group) => {
      const { radius, straight } = sizeOf(group, maxTypes)
      const [x, y] = [group.x * scale, group.y * scale]
      const half = radius + straight / 2
      return { group, left: x - half, right: x + half, top: y - radius, bottom: y + radius }
    })
    if (selected) this.placeBeside(selected)
  }

  private box(group: Group, event: MapEvent, side: Side, distance: number): PlacedName {
    const [x, y] = [group.x * this.scale, group.y * this.scale]
    const { lines, width } = event.name
    const height = lines.length * NAME_LINE_HEIGHT
    const isBeside = side === 'left' || side === 'right'
    const left = side === 'right' ? x + distance : side === 'left' ? x - distance - width : x - width / 2
    const top = isBeside ? y - height / 2 : side === 'below' ? y + distance : y - distance - height
    return {
      group,
      name: { id: event.id, lines, side, distance },
      left,
      right: left + width,
      top,
      bottom: top + height,
    }
  }

  private inTheWay = (box: GroupBox) =>
    this.placed.filter((other) => other.group !== box.group && overlap(box, other, NAME_SPACE))

  /**
   * Places the name of a single event on the first free side of its point, if possible without
   * covering an icon. Returns the group whose name is in the way when no side is free.
   */
  placeBeside(group: Group): Group | undefined {
    const [event] = group.events
    const distance = sizeOf(group, this.maxTypes).radius + NAME_GAP
    const boxes = SIDES.map((side) => this.box(group, event!, side, distance))
    const free = boxes.filter((box) => this.inTheWay(box).length === 0)
    const best =
      free.find((box) => !this.coversIcon(box) && !this.coversMore(box)) ?? free[0]
    if (best) {
      this.placed.push(best)
      return undefined
    }
    return this.blocking(boxes)
  }

  private coversIcon = (box: GroupBox) =>
    this.icons.some((icon) => icon.group !== box.group && overlap(box, icon))

  private coversMore = (box: GroupBox) =>
    [...this.more.values()].some((more) => more.group !== box.group && overlap(box, more))

  /** The distance from a merged icon to the free place under its names. */
  private under = (group: Group) =>
    this.placed
      .filter((name) => name.group === group)
      .reduce(
        (sum, { name }) => sum + name.lines.length * NAME_LINE_HEIGHT,
        ICON.size / 2 + NAME_GAP,
      )

  private moreUnder(group: Group): PlacedMore {
    const distance = this.under(group)
    const [x, top] = [group.x * this.scale, group.y * this.scale + distance]
    return {
      group,
      distance,
      left: x - this.moreWidth / 2,
      right: x + this.moreWidth / 2,
      top,
      bottom: top + NAME_LINE_HEIGHT,
    }
  }

  /**
   * Places the names of the states among the first events of a merged icon under it, one below another,
   * and "show N more" below them.
   */
  placeStates(group: Group): Group | undefined {
    for (const event of group.events.slice(0, MAX_NAMES).filter(isState)) {
      const box = this.box(group, event, 'below', this.under(group))
      if (this.inTheWay(box).length === 0) {
        this.placed.push(box)
        continue
      }
      const blocking = this.blocking([box])
      if (blocking) return blocking
    }
    if (group.events.length > MAX_NAMES) this.more.set(group, this.moreUnder(group))
    return undefined
  }

  /** Adds the names of ordinary events that have room, also for "show N more" below them. */
  placeOthers(group: Group) {
    for (const event of group.events.slice(0, MAX_NAMES).filter((event) => !event.isState)) {
      const box = this.box(group, event, 'below', this.under(group))
      if (this.inTheWay(box).length > 0 || this.coversMore(box)) continue
      this.placed.push(box)
      if (!this.more.has(group)) continue
      const more = this.moreUnder(group)
      if (this.inTheWay(more).length > 0 || this.coversMore(more) || this.coversIcon(more)) {
        this.placed.pop()
      } else this.more.set(group, more)
    }
  }

  /** The selected event never merges, so a name that only it leaves no place for stays hidden. */
  private blocking(boxes: PlacedName[]): Group | undefined {
    for (const box of boxes) {
      const others = this.inTheWay(box).map(({ group }) => group)
      if (others.length > 0 && !others.includes(this.selected!)) return others[0]
    }
    return undefined
  }
}

/** Joins groups until neither icons nor names of states overlap, and places the names. */
function settle(start: Group[], selected: Group | undefined, scale: number, options: MergeOptions) {
  let groups = start
  for (;;) {
    const joined = joinOverlappingIcons(groups, scale, options.maxTypes)
    if (joined !== groups) {
      groups = joined
      continue
    }

    groups = groups.toSorted((a, b) => inOrder(a.events[0]!, b.events[0]!))
    const merged = groups.filter(({ events }) => events.length > 1)
    const singleStates = groups.filter(({ events }) => events.length === 1 && events[0]!.isState)
    const names = new Names(groups, selected, scale, options)
    // Names under merged icons cannot move, so they take their places before the others.
    const pair = firstPair([
      ...merged.map((group) => () => [group, names.placeStates(group)] as const),
      ...singleStates.map((group) => () => [group, names.placeBeside(group)] as const),
    ])
    if (!pair) {
      for (const group of merged) names.placeOthers(group)
      return { groups, names: names.placed, more: names.more }
    }
    groups = [
      ...groups.filter((group) => !pair.includes(group)),
      groupOf(pair.flatMap(({ events }) => events)),
    ]
  }
}

const isState = (event: MapEvent) => event.isState

/** Runs the steps in turn until one finds a group that is in the way of another. */
function firstPair(steps: (() => readonly [Group, Group | undefined])[]): Group[] | undefined {
  for (const step of steps) {
    const [group, blocking] = step()
    if (blocking) return [group, blocking]
  }
  return undefined
}

/** The icons for every quarter of a zoom level, from the farthest zoom to the closest. */
export function mergeEvents(events: MapEvent[], options: MergeOptions): Level[] {
  const { selectedId, maxTypes } = options
  const selectedEvent = events.find(({ id }) => id === selectedId)
  const selected = selectedEvent && groupOf([selectedEvent])
  let groups = events.filter((event) => event !== selectedEvent).map((event) => groupOf([event]))

  const levels: Level[] = []
  for (let index = (MAX_ZOOM - MIN_ZOOM) * LEVELS_IN_ZOOM; index >= 0; index--) {
    const zoom = MIN_ZOOM + index / LEVELS_IN_ZOOM
    // Each level starts from the closer one, so zooming in only separates events.
    const settled = settle(groups, selected, WORLD * 2 ** zoom, options)
    groups = settled.groups
    const icons = (selected ? [...groups, selected] : groups).map(
      (group): MapIcon => ({
        events: group.events,
        point: group.events.length === 1 ? group.events[0]!.point : fromWorld(group),
        types: typesOf(group, maxTypes),
        names: settled.names.filter((name) => name.group === group).map(({ name }) => name),
        moreDistance: settled.more.get(group)?.distance,
      }),
    )
    levels.unshift({ zoom, icons })
  }
  return levels
}

/** The place of the level at or just below a zoom. */
export function levelIndex(zoom: number): number {
  // A zoom that an animation reaches can be a hair below the level.
  const index = Math.floor((zoom - MIN_ZOOM) * LEVELS_IN_ZOOM + 1e-6)
  return Math.min(Math.max(index, 0), (MAX_ZOOM - MIN_ZOOM) * LEVELS_IN_ZOOM)
}

/** The farthest zoom, closer than the current one, at which events no longer share one icon. */
export function separationZoom(levels: Level[], ids: string[], zoom: number): number {
  const separate = levels
    .slice(levelIndex(zoom) + 1)
    .find(({ icons }) => !icons.some(({ events }) => ids.every((id) => events.some((e) => e.id === id))))
  return separate?.zoom ?? MAX_ZOOM
}

const EARTH_RADIUS = 6371
/** Events this close to each other, in kilometres, count as in one place. */
const ONE_PLACE = 10

/** Whether all events lie so close together that zooming in on them is of no use. */
export const areInOnePlace = (points: [number, number][]) =>
  points.every((a, index) => points.slice(index + 1).every((b) => kilometres(a, b) <= ONE_PLACE))

function kilometres([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const radians = Math.PI / 180
  const haversine = (angle: number) => Math.sin((angle * radians) / 2) ** 2
  const part =
    haversine(lat2 - lat1) +
    Math.cos(lat1 * radians) * Math.cos(lat2 * radians) * haversine(lon2 - lon1)
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(part))
}
