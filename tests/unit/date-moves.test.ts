import { describe, expect, it } from 'vitest'
import { dateMove } from '../../app/time/date-moves.ts'

const YEAR = 2026
const none = { isSelected: false }
const selected = (start: string, end?: string) => ({
  isSelected: true,
  event: { start: { date: start }, end: end ? { date: end } : undefined },
})

describe('a date button', () => {
  it.each([
    ['moves without an event', '1650', 1, none, { to: '1660' }],
    ['stops at the first date', '-10000', -1, none, { reason: 'firstDate' }],
    ['stops at the current year', '2026', 1, none, { reason: 'lastDate' }],
    ['stays before the start of the event', '1640', -1, selected('1648', '1649'), { reason: 'beforeEvent' }],
    ['stays after the end of the event', '1640', 1, selected('1648', '1649'), { reason: 'afterEvent' }],
    ['moves to a step with one day of the event', '1640', 1, selected('1648', '1650-01-01'), { to: '1650' }],
    ['follows the event into the next era', '1475', 1, selected('1480', '1520'), { to: '1500' }],
    ['stops in the next era', '1520', 1, selected('1480', '1520'), { reason: 'afterEvent' }],
    ['stops at the current year with an event that goes on', '2026', 1, selected('1992'), { reason: 'lastDate' }],
    ['waits for the event', '1650', 1, { isSelected: true }, { reason: 'eventNotLoaded' }],
    ['waits for the date', undefined, 1, { isSelected: true }, { reason: 'eventNotLoaded' }],
  ] as const)('%s', (_what, date, direction, selection, move) =>
    expect(dateMove(date, direction, YEAR, selection)).toEqual(move),
  )
})
