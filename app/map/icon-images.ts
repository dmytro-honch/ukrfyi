import type { Map } from 'maplibre-gl'
import { EVENT_COLORS, type EventType } from '../../shared/event-types.ts'
import { TYPE_ICONS } from '../type-icons.ts'
import { isNumberFontReady, NUMBER_FONT } from './measure-names.ts'
import { ICON, mergedWidth, type MapIcon } from './merge-events.ts'

/** Free space around an icon for its shadow. */
const MARGIN = 4
const SHADOW = 3
/** The design's icons have a 24 × 24 grid. */
const GRID = 24
const TYPE_IN_POINT = 18

const COLORS = {
  background: '#000000',
  border: '#cdcdcd',
  number: '#ffffff',
  shadow: 'rgb(255 255 255 / 0.2)',
}

type Context = CanvasRenderingContext2D

/** Draws the icon of a type, or the dot of a neighbouring state, around a middle. */
function drawType(context: Context, type: EventType, x: number, y: number, size: number) {
  context.save()
  context.translate(x, y)
  if (type === 'context') {
    context.fillStyle = EVENT_COLORS.context
    context.fill(circle(0, 0, size * 0.3))
  } else {
    context.scale(size / GRID, size / GRID)
    context.translate(-GRID / 2, -GRID / 2)
    context.strokeStyle = EVENT_COLORS[type]
    context.lineWidth = 2
    context.lineCap = context.lineJoin = 'round'
    const svg = new DOMParser().parseFromString(TYPE_ICONS[type], 'image/svg+xml').documentElement
    for (const element of svg.children) {
      const number = (name: string) => Number(element.getAttribute(name))
      context.stroke(
        element.tagName === 'circle'
          ? circle(number('cx'), number('cy'), number('r'))
          : new Path2D(element.getAttribute('d')!),
      )
    }
  }
  context.restore()
}

function circle(x: number, y: number, radius: number) {
  const path = new Path2D()
  path.arc(x, y, radius, 0, 2 * Math.PI)
  return path
}

function drawPoint(context: Context, type: EventType) {
  if (type === 'context') {
    context.fillStyle = EVENT_COLORS.context
    context.strokeStyle = COLORS.background
    context.lineWidth = 1.5
    const dot = circle(0, 0, ICON.dot / 2 - 1)
    context.fill(dot)
    context.stroke(dot)
    return
  }
  context.fillStyle = COLORS.background
  context.strokeStyle = EVENT_COLORS[type]
  context.lineWidth = 2
  const disc = circle(0, 0, ICON.size / 2 - 1)
  context.fill(disc)
  context.stroke(disc)
  drawType(context, type, 0, 0, TYPE_IN_POINT)
}

function drawMerged(context: Context, types: EventType[], events: number) {
  const width = mergedWidth(types.length, events)
  const capsule = (down: number) => {
    const path = new Path2D()
    path.roundRect(-width / 2 + 0.5, -ICON.size / 2 + 0.5 + down, width - 1, ICON.size - 1, ICON.size / 2)
    return path
  }
  context.fillStyle = COLORS.shadow
  context.fill(capsule(SHADOW))
  context.fillStyle = COLORS.background
  context.fill(capsule(0))
  context.strokeStyle = COLORS.border
  context.lineWidth = 1
  context.stroke(capsule(0))

  let x = -width / 2 + ICON.end
  for (const type of types) {
    drawType(context, type, x + ICON.type / 2, 0, ICON.type)
    x += ICON.type + ICON.gap
  }
  context.fillStyle = COLORS.number
  context.font = NUMBER_FONT
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(events), (x + width / 2 - ICON.end) / 2, 1)
}

/** Gives the map the picture of an icon, once for each look, and returns its name. */
export function iconImage(map: Map, { events, types }: MapIcon): string {
  const isMerged = events.length > 1
  // A number drawn before its font has arrived is another picture.
  const font = isNumberFontReady() ? '' : ' without font'
  const name = isMerged
    ? `merged ${types.join(' ')} ${events.length}${font}`
    : `point ${events[0]!.type}`
  if (map.hasImage(name)) return name

  const ratio = Math.max(2, Math.ceil(window.devicePixelRatio))
  const canvas = document.createElement('canvas')
  const width = isMerged ? mergedWidth(types.length, events.length) : ICON.size
  canvas.width = (width + 2 * MARGIN) * ratio
  canvas.height = (ICON.size + 2 * MARGIN) * ratio
  const context = canvas.getContext('2d')!
  context.scale(ratio, ratio)
  context.translate(width / 2 + MARGIN, ICON.size / 2 + MARGIN)
  if (isMerged) drawMerged(context, types, events.length)
  else drawPoint(context, events[0]!.type)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  map.addImage(name, image, { pixelRatio: ratio })
  return name
}
