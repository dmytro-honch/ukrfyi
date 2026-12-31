import atom from '../design/icons/atom.svg?raw'
import coins from '../design/icons/coins.svg?raw'
import drama from '../design/icons/drama.svg?raw'
import landmark from '../design/icons/landmark.svg?raw'
import swords from '../design/icons/swords.svg?raw'
import user from '../design/icons/user.svg?raw'
import users from '../design/icons/users.svg?raw'
import type { EventType } from '../shared/event-types.ts'

/** The icon of each type, as the text of its file. A neighbouring state has none: it is a plain grey dot. */
export const TYPE_ICONS: Record<Exclude<EventType, 'context'>, string> = {
  science: atom,
  culture: drama,
  military: swords,
  social: users,
  economy: coins,
  people: user,
  state: landmark,
}
