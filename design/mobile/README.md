# Mobile prototype

Clickable phone prototype of Part 1, made 2026-12-29. The Figma design covers desktop only. Open `index.html` in a browser: a phone shows it full screen, a wide screen shows it in a frame with a 360 / 390 px switch.

**This is a visual reference, not application code.** Do not copy it into the app. The [PRD](../../_bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md) (E01 to E03) holds the rules; if the two differ, the PRD wins.

| Address | Screen |
|---|---|
| `index.html#start` | Map, everything closed |
| `index.html#list` | Event list |
| `index.html#filters` | List with filters, some active |
| `index.html#article` | Collapsed article |
| `index.html#article-open` | Expanded article |

Colours and control sizes come from `../figma/tokens/view.css`, icons from `../icons/`. `map.webp` is a crop of `../figma/assets/map-background.png` without the city dots.

## Not real

- All events are fake. The map is a still picture: no zoom or panning.
- Interface texts are in the file. The app keeps them in translation resources.
- Loading and error states are not drawn. E01's design defines what they do.

## Choices made here, not yet in the PRD

- With no event selected, the selected date and its crosshair are white.
- The selected date sits above the timeline and the other dates below, so they never overlap near the ends of an era.
- The article text is 14px instead of the design's 12px.
- There are no zoom or settings buttons. The menu button does nothing yet.
