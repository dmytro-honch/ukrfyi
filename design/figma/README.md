# Figma snapshot

Local copy of the design, taken 2026-12-28. **Read these files instead of calling Figma**: the account is on the free plan. Go back only if the design changes.

Source: https://www.figma.com/design/tq1jlpi8yM50aaPutpqz4R/UKR (`View` is node `0:3`; the `Components` page is `71:6`)

## Files

| Path | Contents |
|---|---|
| `view@2x.png` | Visual target: the `View` frame, 1920×960, exported at 2x |
| `view.svg` | The same frame as vectors, text outlined, map embedded |
| `raw/view-nodes.txt` | Layer tree: `id TYPE "name" x,y,width,height`, fills, strokes, effects, fonts and full texts. Coordinates are relative to the frame |
| `raw/components-nodes.txt`, `components.png` | Same for the `Components` page. Child coordinates are relative to their frame; the insides of the `Icons` frame are not listed |
| `raw/paint-styles.txt`, `raw/variables-and-text-styles.json` | All 456 paint styles, 49 variables and 15 text styles |
| `tokens/view.css` | Values the `View` frame really uses |
| `tokens/material.css` | Material theme: 6 schemes, palettes, type scale |
| `tokens/tokens.json` | Both of the above as JSON |
| `assets/map-background.png` | Map of Europe, 1918×1080, with Ukraine's regions and two city dots baked in |
| `assets/ukraine-regions.svg` | 27 region shapes with ids `UA-05` … `UA-77` (hidden layer in Figma) |
| `assets/view/` | Buttons, markers and handles from the frame |
| `components-icons.svg` | Icon library as a sheet |

## Decisions

- **The map is not taken from this design** (2026-12-28): a ready-made map solution will be used. Treat `map-background.png` and `ukraine-regions.svg` as reference only.
- **The icons are used.** Use the cleaned set in `../icons/`; `assets/view/` and `components-icons.svg` keep the original exports.

## Good to know

- `View` uses raw colours. No variable or style is attached to it, so the Material theme is in the file but **not applied to this screen**. Names in `view.css` are ours, not Figma's.
- Font: Inter 12px, Regular and Bold, automatic line height (15px). The Material type scale uses Roboto. No font files are included.
- There is no auto layout and there are no components: everything is placed absolutely. Responsive behaviour is not designed.
- The numbers in the events list ("1.", "2.") are list formatting, so they are missing from the texts in `raw/`.
- Timeline: major points every 198px (1000 years), minor dots 2×2. Before 6000 bc they are `#cdcdcd`, after it `#888888`. The last label, 750 bc, does not follow the scale.
- `selector-eras.svg` and `year-picker.svg` contain outlined text. Use them as reference and build real controls.
- Many icon names are generic in Figma (`Group 26`, `Cross` for an arrow), so files in `../icons/` are named by appearance.

## Oddities in the source design

- Typo: "Показувати ліше" should be "Показувати лише".
- Interface language is mixed: "Age", "Filters", "Events", "bc" next to Ukrainian.
- The selected date is 6400 bc, but the Trypillia culture shown is dated 5400–2700 BC.
- The "Events" heading is duplicated (`86:23` and `86:24`).
- Colours differ slightly between pages: economy is `#ffbf00` in `View`; the yellow dot in `Components` is `#ffea00`.
