import { useEffect, useEffectEvent, useId, useRef, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import leftIcon from '../../design/icons/chevron-left.svg?raw'
import rightIcon from '../../design/icons/chevron-right.svg?raw'
import { formatDate } from '../../shared/dates.ts'
import type { Direction } from '../../shared/eras.ts'
import type { EventSummary } from '../../shared/event.ts'
import type { Language } from '../../shared/languages.ts'
import { Icon } from '../Icon.tsx'
import { dateMove, type DateMove } from './date-moves.ts'

/** How long a button is held before the date keeps moving, in milliseconds. */
const HOLD_DELAY = 400
/** Between two steps while a button is held. */
const HOLD_STEP = 130

interface Props {
  /** Missing while the date of a linked event is not known yet. */
  date?: string
  language: Language
  isSelected: boolean
  /** The selected event, once it is loaded. */
  event?: Pick<EventSummary, 'start' | 'end'>
  onMove: (date: string) => void
  barRef: Ref<HTMLDivElement>
}

/** The selected date between the buttons that move it. */
export function DateButtons({ date, language, isSelected, event, onMove, barRef }: Props) {
  const { t } = useTranslation()
  const reasonId = useId()
  const [hovered, setHovered] = useState<Direction>()
  const [focused, setFocused] = useState<Direction>()

  const currentYear = new Date().getFullYear()
  const moveIn = (direction: Direction) =>
    dateMove(date, direction, currentYear, { isSelected, event })
  const moves = { [-1]: moveIn(-1), 1: moveIn(1) }
  const explained = [hovered, focused].find((direction) => direction && moves[direction].reason)
  const reason = explained && moves[explained].reason

  const button = (direction: Direction) => (
    <DateButton
      label={t(direction < 0 ? 'earlierDate' : 'laterDate')}
      icon={direction < 0 ? leftIcon : rightIcon}
      move={moves[direction]}
      reasonId={explained === direction ? reasonId : undefined}
      onMove={onMove}
      onHover={(isOver) => setHovered(isOver ? direction : undefined)}
      onFocus={(hasFocus) => setFocused(hasFocus ? direction : undefined)}
    />
  )

  return (
    <div className="date-bar" ref={barRef}>
      <div className="date-buttons">
        {button(-1)}
        <div className="selected-date">
          {t('date')}
          <output>{date && formatDate(date, language)}</output>
        </div>
        {button(1)}
        {reason && (
          <p className="reason" role="tooltip" id={reasonId}>
            {t(reason)}
          </p>
        )}
      </div>
    </div>
  )
}

interface ButtonProps {
  label: string
  icon: string
  move: DateMove
  /** The element that says why the button is inactive, while it shows. */
  reasonId?: string
  onMove: (date: string) => void
  onHover: (isOver: boolean) => void
  onFocus: (hasFocus: boolean) => void
}

function DateButton({ label, icon, move, reasonId, onMove, onHover, onFocus }: ButtonProps) {
  const [isHeld, setHeld] = useState(false)
  /** The button has moved the date while it was held, so the click at the end must not. */
  const hasRepeated = useRef(false)

  const step = () => {
    if (move.to !== undefined) onMove(move.to)
  }
  const repeat = useEffectEvent(() => {
    hasRepeated.current = true
    step()
  })
  useEffect(() => {
    if (!isHeld) return
    let timer = window.setTimeout(() => {
      repeat()
      timer = window.setInterval(repeat, HOLD_STEP)
    }, HOLD_DELAY)
    // Another window can take the release of the button.
    const stop = () => setHeld(false)
    window.addEventListener('blur', stop)
    return () => {
      // A browser clears timeouts and intervals with either function.
      clearTimeout(timer)
      window.removeEventListener('blur', stop)
    }
  }, [isHeld])

  return (
    <button
      type="button"
      aria-label={label}
      // A disabled button could not get the focus and say why it does nothing.
      aria-disabled={move.to === undefined}
      aria-describedby={reasonId}
      onPointerDown={({ button }) => {
        if (button !== 0) return
        hasRepeated.current = false
        setHeld(true)
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerEnter={({ pointerType }) => {
        if (pointerType === 'mouse') onHover(true)
      }}
      onPointerLeave={() => {
        setHeld(false)
        onHover(false)
      }}
      onFocus={() => onFocus(true)}
      onBlur={() => onFocus(false)}
      // A long touch must not open a menu.
      onContextMenu={(event) => event.preventDefault()}
      onClick={({ currentTarget, detail }) => {
        // Safari does not focus a button that is pressed.
        currentTarget.focus()
        // A click of the keyboard has no number, and never ends a hold.
        if (detail === 0 || !hasRepeated.current) step()
      }}
    >
      <Icon svg={icon} />
    </button>
  )
}
