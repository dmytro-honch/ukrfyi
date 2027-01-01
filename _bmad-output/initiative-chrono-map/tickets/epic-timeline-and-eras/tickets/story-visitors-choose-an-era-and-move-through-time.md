---
id: 1
type: story
title: "Visitors choose an era and move through time"
parent: epic-timeline-and-eras
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18]
invariants: [INV-4, INV-5]
context: [_bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md, _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md, design/mobile/index.html]
after: [epic-map-with-events]
refined: true
hitl: false
risk: medium
---

# Visitors choose an era and move through time

## Description

Today the date comes only from the address. After this story a visitor moves through time on the site itself.

**What the visitor gets**

- A selector at the top with six eras and their years. An era opens at its first date.
- The selected date at the bottom, between a left and a right button. One press is one step of the era; holding a button keeps moving.
- A way through all eras: after the last step of an era the button opens the next one.
- With an event open, movement only within the dates of that event. An inactive button says why it does not move.

**What changes for links**

- A date between two steps opens the earlier step.
- A link to an event at a date when it does not exist shows the map of that date and a message.

**What the story adds to the content**

- Clearly fake test events in every era, because all test events now start between 1648 and 1733.

## Requirements

Era

- **E02-REQ-01 — Era selector:** The app shall show a selector at the top with the name of the era that contains the selected date.
- **E02-REQ-02 — List of eras:** WHEN a visitor opens the selector, the app shall list the six eras with their from and to dates.
- **E02-REQ-03 — Choose an era:** WHEN a visitor chooses another era, the app shall set the selected date to the first date of that era.
- **E02-REQ-04 — Era clears the selection:** WHEN a visitor chooses another era, the app shall clear the selection.
- **E02-REQ-05 — Close the list of eras:** WHEN a visitor presses `Esc`, clicks outside the open list of eras or presses the selector again, the app shall close only that list.

Date buttons

- **E02-REQ-06 — Selected date:** The app shall show the selected date between a left and a right button at the bottom of the map.
- **E02-REQ-07 — One step:** WHEN a visitor presses a date button, the app shall move the selected date by one step of the era in that direction.
- **E02-REQ-08 — Map follows:** WHEN the selected date changes, the map shall show the events of the new date.
- **E02-REQ-09 — Hold a button:** WHILE a visitor holds a date button, the app shall keep moving the selected date in that direction.
- **E02-REQ-10 — Era border:** WHEN a step leads out of the era, the app shall move the selected date to the nearest step of the neighbouring era.
- **E02-REQ-11 — Within the event:** WHILE an event is selected, the date buttons shall move only to steps that the event overlaps.
- **E02-REQ-12 — Event in two eras:** WHEN a date button leads into another era while an event is selected, the app shall keep the selection.
- **E02-REQ-13 — Inactive button:** IF a date button has no step to move to, THEN the app shall make it inactive.
- **E02-REQ-14 — Why inactive:** WHEN a visitor hovers over, focuses or presses an inactive date button, the app shall show why it is inactive.
- **E02-REQ-15 — Date in the URL:** WHEN the selected date changes, the app shall put it in the URL without a new entry in the browser's history.
- **E02-REQ-16 — Buttons on a phone:** WHILE an article or a list of events is open at phone width, the date buttons shall stay visible below it.

Dates in links

- **E02-REQ-17 — Date between steps:** WHEN a link has a date that is not a step of its era, the app shall select the step that contains it.
- **E02-REQ-18 — Event not at that date:** IF a link names an event and a date at which the event does not exist, THEN the app shall show the map at that date with a message that the event does not exist at it.

## Invariants & Boundaries

- Binding invariants: `INV-4` (Addressable view), `INV-5` (Translatable interface)
- Must not change: the years and steps of the eras, which events show at a date, the ways to close an article, what Back does after a visitor picks an event.
- Other work: the timeline (story 2), the list of events and the filters (E03), broken dates and dates after the current year in a link (E04).

## Verification

The test events need: at least two in each era at different steps; one that lasts from 1480 to 1520; one that lasts a single step; one without an end that is still going on in the current year. Their titles and texts say that they are test data.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01, 02 | Open `/uk/?date=1650`, then the selector | "Ранній новий час"; six eras with their from and to dates | Browser test |
| E02-REQ-03, 04 | An event is open at 1650; choose Medieval | The date is 375, the article is closed, the event is not in the address | Browser test |
| E02-REQ-05 | List of eras open over an article; `Esc`, a click outside, the selector | The list closes each time; the article stays | Browser test |
| E02-REQ-06, 07, 08 | One press to the right from the first date of each era | 9000 BCE, 650 BCE, 400, 1510, 1805, 1992; the map shows the events of that date | Unit test for the dates, browser test for the map |
| E02-REQ-07 | To the right from 50 BCE, then back | 50 CE, then 50 BCE | Unit test |
| E02-REQ-09 | Hold the right button for 2 seconds, release | The date moves several steps and stops; the map then shows the events of the last date, not of an earlier one | Browser test |
| E02-REQ-10 | To the right from 1000 BCE, 350, 1475, 1790, 1990; then to the left each time | 750 BCE, 375, 1500, 1800, 1991; then the starting date again. The selector names the new era | Unit test, browser test for 1475 |
| E02-REQ-11, 13 | The event of a single step is open | Both buttons are inactive; the date does not change | Browser test |
| E02-REQ-12 | The event of 1480–1520 is open at 1475, to the right | 1500, the article stays open | Browser test |
| E02-REQ-13 | 10000 BCE; the current year | The left button is inactive; the right button is inactive | Browser test with a fixed clock |
| E02-REQ-14 | Hover over, focus and tap an inactive button, with an event and at 10000 BCE | The reason shows each time, and it differs between the two cases | Browser test, also with touch |
| E02-REQ-15 | Move three steps, then Back | The address had the new date each time; Back leaves the site | Browser test |
| E02-REQ-16 | Article, then the list of events in one place, at 360 px | The date buttons are visible and work below them | Browser test |
| E02-REQ-17 | `?date=1655`; `?date=1655-03` | The date is 1650, also in the address | Unit test, browser test |
| E02-REQ-18 | A test event of 1650–1655 with `?date=1700` | The map at 1700 with its events, a message, no article | Browser test |
| INV-4 | Copy the address after moving to another era | The same date and era in a new window | Browser test |
| INV-5 | The selector and the reasons in `uk`, `en`, `pl` | Texts in the language of the address | Browser test in each language |

Verify: On `https://ukr.fyi`, each of the six eras opens from the selector, the buttons move the date by its step and different test events show; with an event selected they stop at its ends and say why.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-timeline-and-eras/epic-timeline-and-eras.md, sections Requirements, Notes
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E02: Timeline and eras
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-4, AD-6, AD-8, AD-12), section Consistency conventions
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, section Component and state flows
- design — design/figma/README.md
- design — design/icons/README.md
- design — design/mobile/README.md

## Notes

- The lists of test events in the site's content and in the browser tests are separate; both need the new events.
- Decision: 2026-12-31 — choosing the era that is already open only closes the dropdown of the era selector; the date and the selection stay.
- Decision: 2026-12-31 — holding a button goes on across the border of an era.
- Decision: 2026-12-31 — at the first step of the first era and at the current year a button is inactive too, with its own explanation.
- Decision: 2026-12-31 — after the message that an event does not exist at the date, the address no longer names the event, as with an unknown event.
- Decision: 2026-12-31 — the maintainer approved this ticket.
