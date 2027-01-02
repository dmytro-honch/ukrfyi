---
type: epic
title: "Timeline and eras"
parent: initiative-chrono-map
covers: [CAP-2]
okrs: []
invariants: [INV-4, INV-5]
sources:
  - _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md
  - _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md
companions:
  - design/mobile/README.md
  - _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md
after: [epic-map-with-events]
refined: true
risk: medium
---

# Timeline and eras

## Description

Controls for time. Until now the selected date comes only from the address. After this epic a visitor chooses an era at the top, moves the date with two buttons at the bottom, and sees on a timeline where that date lies in the era.

## Outcome

A visitor chooses an era and moves through time.

## Invariants

- **INV-4 — Addressable view:** The app shall keep the language, the selected date, which sets the era, the filters and the selected event in the URL.
- **INV-5 — Translatable interface:** The app shall take every interface string from translation resources.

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

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants |
| --- | --- | --- | --- |
| **S1** | A visitor chooses an era and moves the date with the buttons, and the map follows | E02-REQ-01 to E02-REQ-18 | INV-4, INV-5 |
| **S2** | A visitor sees the era, the selected date and the selected event on the timeline | E02-REQ-19 to E02-REQ-30 | INV-5 |

## Done when

- In each of the six eras the buttons move the date by that era's step and the map shows other test events.
- The buttons go from one era to the next and back.
- With an event selected, the buttons stop at its first and last step and say why.
- The timeline shows the era, the selected date and the span of the selected event, on a wide screen and at phone width.
- At phone width the date buttons and the timeline stay visible below an open article.

## Boundaries

- Non-goal: the period filter, which moves the flags and darkens the timeline outside the period; owner: epic-event-list-and-filters.
- Non-goal: the list of events of an era; owner: epic-event-list-and-filters.
- Non-goal: the default date, and links with broken dates or dates after the current year; owner: epic-direct-links-and-languages.
- Non-goal: changing the date by the timeline, by swipes or by keyboard shortcuts. The buttons work with the keyboard like any button.
- Non-goal: real historical content.

## References

- parent — _bmad-output/initiative-chrono-map/initiative-chrono-map.md, section Capabilities
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E02: Timeline and eras
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-4, AD-6, AD-8, AD-9, AD-12), section Consistency conventions
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-18), section Component and state flows
- design — design/figma/README.md
- design — design/mobile/README.md (visual reference; the PRD wins where they differ)

## Notes

- Decision: 2026-12-31 — no separate PRD, UX or architecture document for this epic: the PRD, the Figma design, the mobile prototype and the maintainer's answers settle it, and the era list and the steps already exist in the code.
- Decision: 2026-12-31 — the years of the eras stay as in the PRD.
- Decision: 2026-12-31 — an era opens at its first date, also Early Modern, where the prototype opens 1650.
- Decision: 2026-12-31 — at the end of an era the buttons go on to the next one. The prototype stops there.
- Decision: 2026-12-31 — with an event selected the buttons move only within it, and an inactive button explains itself. An event that lasts into the next era stays selected there.
- Decision: 2026-12-31 — in a link the date has priority. If the event does not exist at it, the visitor sees a message. This replaces the E01 rule that such a link shows the general description.
- Decision: 2026-12-31 — a link date between two steps opens the earlier step. This replaces the E01 decision of 2026-12-29 that it covers the time up to the next step.
- Decision: 2026-12-31 — steps in the Ancient era count from its start: 750, 650 … 50 BCE, 50 … 350 CE.
- Decision: 2026-12-31 — without a period filter the flags stand at the ends of the era. E03 moves them.
- Decision: 2026-12-31 — choosing another era clears the selection here and not in E03, because the selector is built here.
- Decision: 2026-12-31 — holding a button works as in the prototype: a pause of 0.4 seconds, then about 8 steps a second.
- Decision: 2026-12-31 — names of the eras, in translation resources: Доісторична, Антична, Середньовіччя, Ранній новий час, Новий час, Новітній час; Prehistoric, Ancient, Medieval, Early Modern, Modern, Contemporary; Prehistoria, Starożytność, Średniowiecze, Wczesna nowożytność, Nowożytność, Współczesność.
- Decision: 2026-12-31 (product owner) — two stories in one lane. The controls come first, because the main risk is whether the map keeps up with a held button.
- Decision: 2026-12-31 — choosing the era that is already open only closes the dropdown of the era selector; the date and the selection stay.
- Decision: 2026-12-31 — holding a button goes on across the border of an era.
- Decision: 2026-12-31 — at the first step of the first era and at the current year a button is inactive too, with its own explanation.
- Decision: 2027-01-02 — the header of an article shows how long the event lasts, and not the selected date. The dates of an entry stay above its text. This replaces the E01 rule that the header shows the selected date.
- Decision: 2027-01-02 — on the timeline the selected date stands in the row of the other dates. An event of a single year has no length there.
