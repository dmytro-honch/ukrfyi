---
id: 2
type: story
title: "Visitors see where they are in time"
parent: epic-timeline-and-eras
covers: [E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-28, E02-REQ-29, E02-REQ-30]
invariants: [INV-5]
context: [_bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md, _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md, design/mobile/index.html]
after: [1]
refined: true
hitl: false
risk: low
---

# Visitors see where they are in time

## Description

The date buttons move through time, but a visitor cannot see how long the era is or where the date lies in it. After this story a timeline at the bottom shows both.

**What the visitor gets**

- The whole era in the width of the screen, with its first and last dates and as many other dates as fit.
- A crosshair at the selected date.
- The span of the open event, in the colour of its point.
- Two flags at the ends of the era. The period filter of E03 will move them.

The timeline only informs: nothing on it can be pressed or dragged.

## Requirements

Timeline

- **E02-REQ-19 — Whole era:** The timeline shall show the whole era across the width of the screen, below the date buttons.
- **E02-REQ-20 — Dates always shown:** The timeline shall always show the from and to dates of the era and the selected date.
- **E02-REQ-21 — Other dates:** The timeline shall show only as many other dates as fit without overlapping.
- **E02-REQ-22 — End of the last era:** The timeline shall end the last era at the current year.
- **E02-REQ-23 — Only informs:** The timeline shall not react to clicks, touches or dragging.
- **E02-REQ-24 — Crosshair:** The timeline shall mark the selected date with a crosshair.
- **E02-REQ-25 — Flags:** The timeline shall show one flag at the from date and one at the to date of the era.
- **E02-REQ-26 — Span of the event:** WHILE an event is selected, the timeline shall show the part of its span that lies in the era.
- **E02-REQ-27 — No other events:** WHILE no event is selected, the timeline shall show no events.
- **E02-REQ-28 — Colour of the event:** WHILE an event is selected, the selected date, its crosshair and the span shall have the colour of the event's point.
- **E02-REQ-29 — Colour without an event:** WHILE no event is selected, the selected date and its crosshair shall be white.
- **E02-REQ-30 — Timeline on a phone:** WHILE an article or a list of events is open at phone width, the timeline shall stay visible below it.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Translatable interface)
- Must not change: how the date buttons and the era selector work, the "Unselect" button and the credits of the map staying visible.
- Other work: flags at the dates of a period filter, the darker part outside it, and an event highlighted from the list (E03).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-19, 20 | Each era at 1440 and 360 px | The from and to dates of the era at the two ends, and the selected date | Browser test |
| E02-REQ-20, 21 | The first, a middle and the last step of each era at 1440, 768 and 360 px, in `uk`, `en`, `pl` | No two dates overlap and none leaves the screen | Browser test |
| E02-REQ-22 | The Contemporary era with the clock set to 2030 | The timeline ends at 2030 | Browser test |
| E02-REQ-23 | Click, tap and drag on the timeline | The date, the map and the address do not change | Browser test, also with touch |
| E02-REQ-24 | Press the right button once | The crosshair moves one step to the right | Browser test |
| E02-REQ-25 | Any era without an event, then with one | One flag at each end of the era both times | Browser test |
| E02-REQ-26 | The event of 1480–1520 at 1475, then at 1500 | The span reaches the right end of Medieval, then starts at the left end of Early Modern | Browser test |
| E02-REQ-26, 27 | Open an event, close its article | The span appears and disappears | Browser test |
| E02-REQ-28, 29 | Open a military event, close it | The date, the crosshair and the span have the colour of its point; then the date and the crosshair are white | Browser test |
| E02-REQ-30 | An article collapsed and expanded, then the list of events in one place, at 360 px | The timeline is visible below each of them | Browser test |
| INV-5 | The timeline in `uk`, `en`, `pl` in the Ancient era | BCE dates in the language of the address | Browser test |

Verify: On `https://ukr.fyi`, the timeline of each era shows its from and to dates and the selected date, and opening an event adds its span in the colour of its point, also at phone width.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-timeline-and-eras/epic-timeline-and-eras.md, sections Requirements, Notes
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E02: Timeline and eras
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-4, AD-8, AD-9)
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-18)
- design — design/figma/README.md
- design — design/mobile/README.md

## Notes

- The mobile prototype shows the selected date above the line and the other dates below it, so that they never overlap near the ends of an era.
- Decision: 2026-12-31 — the maintainer approved this ticket.
