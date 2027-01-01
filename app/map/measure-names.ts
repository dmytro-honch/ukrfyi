/** The size of the names in pixels. */
export const NAME_SIZE = 14
const MAX_WIDTH = 9 * NAME_SIZE
/** The same files that the map draws the names with, as the page knows them. */
const FAMILY = '"Inter Variable"'
/** The font of the number in a merged icon. */
export const NUMBER_FONT = `700 ${NAME_SIZE}px ${FAMILY}`
export const NAME_FONT = `400 ${NAME_SIZE}px ${FAMILY}`
/** After this time in milliseconds the events show anyway, measured in another font. */
const LONGEST_WAIT = 3000

/**
 * Loads the font for some names. Measured without it, they would get wrong sizes.
 * The answer says whether it is ready or late; `loaded` ends when a late font arrives.
 */
export async function loadNamesFont(names: string[]) {
  const loaded = Promise.all([
    document.fonts.load(NAME_FONT, names.join('')),
    document.fonts.load(NUMBER_FONT, '0123456789'),
  ]).catch(console.error)
  const isLate = await Promise.race([
    loaded.then(() => false),
    new Promise<boolean>((resolve) => setTimeout(resolve, LONGEST_WAIT, true)),
  ])
  return { isLate, loaded }
}

export const isNumberFontReady = () => document.fonts.check(NUMBER_FONT, '0123456789')

const context = document.createElement('canvas').getContext('2d')!

export const widthOf = (text: string) => {
  context.font = NAME_FONT
  return context.measureText(text).width
}

/** Breaks a name into lines and measures it. */
export function measureName(name: string): { lines: string[]; width: number } {
  const lines: string[] = []
  for (const word of name.split(/\s+/).filter(Boolean)) {
    const longer = lines.length > 0 ? `${lines.at(-1)} ${word}` : word
    if (lines.length > 0 && widthOf(longer) <= MAX_WIDTH) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  return { lines, width: Math.max(...lines.map(widthOf)) }
}
