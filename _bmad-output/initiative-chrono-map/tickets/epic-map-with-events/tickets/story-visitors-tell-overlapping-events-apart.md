---
id: 4
type: story
title: "Visitors tell overlapping events apart"
parent: epic-map-with-events
covers: [E01-REQ-47, E01-REQ-48, E01-REQ-49, E01-REQ-61, E01-REQ-62, E01-REQ-64, E01-REQ-65, E01-REQ-66, E01-REQ-68, E01-REQ-69]
invariants: [INV-5]
context: [_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/merged-icon-options.png, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md]
after: [3]
refined: true
hitl: false
risk: low
---

# Visitors tell overlapping events apart

## Description

Until now every event has its own point, so close events cover each other when the map is zoomed out. After this story they merge into one icon, and every point shows its type with an icon.

**What the visitor gets**

- One dark capsule in place of overlapping points, with the icons of the event types and the number of events.
- The events apart again after zooming in, by hand or with a click on the capsule.
- An icon in every point, so the type does not depend on colour alone.

**What the project gets**

- One function that decides which events merge. The next story opens a list from its result.

## Requirements

Points

- **E01-REQ-65 — Type icon:** The map shall show each point with the icon of the type that gives the point its colour.
- **E01-REQ-65 — Neighbouring state:** The map shall show a neighbouring state as a plain grey point without an icon.
- **E01-REQ-66 — Point and its area:** WHEN a visitor hovers over a point, the map shall highlight the area of the same event.
- **E01-REQ-66 — Highlight ends:** WHEN the pointer leaves the point, the map shall remove the highlight.

Merging

- **E01-REQ-47 — Merged points:** WHILE the points of several events overlap at the current zoom, the map shall show one icon in place of those points.
- **E01-REQ-47 — Number:** The merged icon shall show the number of all its events, including neighbouring states.
- **E01-REQ-47 — Areas stay:** WHILE events are merged, the map shall still show the area of each of them.
- **E01-REQ-64 — Overlapping names:** IF the names of two states or neighbouring states overlap and moving a name to another side of its point does not help, THEN the map shall merge those events.
- **E01-REQ-48 — Separate again:** WHEN a visitor zooms in until neither points nor names of states overlap, the map shall show each point again.
- **E01-REQ-48 — Zooming in only separates:** WHEN a visitor zooms in, the map shall not merge events that were separate.
- **E01-REQ-69 — Selected event:** WHILE an event is selected, the map shall not merge its point with other points.
- **E01-REQ-69 — Neighbour's name:** IF the name of a neighbouring state would cover the name of the selected event on every side of its point, THEN the map shall hide the neighbouring state's name.

The merged icon

- **E01-REQ-61 — Look:** The merged icon shall be a dark capsule with the icons of up to three different types of its events, followed by the number.
- **E01-REQ-61 — Phone:** WHILE the screen is phone width, the merged icon shall show the icons of up to two different types.
- **E01-REQ-61 — Grey dot:** WHERE a merged icon has a neighbouring state, a grey dot shall stand in the place of its type icon.
- **E01-REQ-62 — Merged names:** The map shall show the names of up to three events under their merged icon.
- **E01-REQ-62 — Order:** The merged icon shall order its events, in the names and the type icons: states, then neighbouring states, each from the largest area, then other events by start date.
- **E01-REQ-68 — No room:** IF the name of an ordinary event under a merged icon would cover another name, THEN the map shall leave that name out.

Click

- **E01-REQ-49 — Click:** WHEN a visitor clicks a merged icon and any two of its events are more than 10 km apart, the map shall zoom in until its events show as at least two icons or points.
- **E01-REQ-49 — No selection:** WHEN a visitor clicks a merged icon, the app shall leave the selection unchanged.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Translatable interface)
- Must not change: which events a date shows, the colours of points and areas, the edges of areas, Crimea and Perekop on the base map, the article and the ways to close it.
- Later in this epic (story 5): the list for events within 10 km of each other, and "show N more". Until then a click on such an icon does nothing, so events at exactly the same point cannot be opened from the map. Only test events are affected.
- Other epics: filters (E03).
- Test content is clearly fake in all three languages, and its territories do not follow any real historical border.

## Verification

The test events need: ordinary events that overlap at country zoom and separate closer in; four or more events of at least four types in one icon; two states whose names overlap while their points do not; a state and a neighbouring state that merge; two events with areas that merge.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-65 | One event of each type, a neighbouring state | Seven points, each with the icon and colour of its type; a plain grey point | Browser test, a look at the screen |
| E01-REQ-66 | Mouse over a point of an event with an area, then away | The area is highlighted, then not | Browser test |
| E01-REQ-47, 48 | Overlapping test events, zoom from 3 to 10 and back | One icon with the right number; separate points; one icon again | Browser test |
| E01-REQ-47 | Two merged events with areas | Both areas show | Browser test |
| E01-REQ-48 | 200 made-up events, every zoom level from far to close | No group ever joins events that were apart at a farther zoom | Unit test of the merging function |
| E01-REQ-64 | Two states with overlapping names, points apart; the same with short names | Merged; not merged, names on different sides if needed | Unit test, browser test |
| E01-REQ-64 | Two ordinary events, points apart, long names | Not merged | Unit test |
| E01-REQ-69 | Select an event that overlaps a neighbouring state | The point of the event stays separate and clickable; the neighbour's name moves aside or disappears, and returns after the selection clears | Browser test |
| E01-REQ-61 | An icon with four types, at 1440 and 360 px | Three type icons and the number; two type icons and the number | Browser test at two widths |
| E01-REQ-61, 62 | A merged state, neighbouring state and two ordinary events | Names of the state, the neighbouring state and the event that starts first; a grey dot in second place | Browser test |
| E01-REQ-68 | A merged icon whose ordinary name would cover the name of a state | The name of the state shows, the ordinary name does not | Unit test |
| E01-REQ-49 | Click an icon whose events are more than 10 km apart | The map zooms in, the events show as at least two icons or points, no article opens | Browser test |

Verify: On `https://ukr.fyi`, zooming out merges close test events into one icon with the right number, and clicking it zooms in until they show separately. Every point shows the icon of its type.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/epic-map-with-events.md, sections Requirements, Notes
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-17, AD-18, AD-19), sections Codebase grounding, Story seam contracts, Component and state flows
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E01: Map with events
- design — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/merged-icon-options.png (option Б; the order of type icons in its middle capsule is wrong)
- design — design/icons/README.md
- design — design/figma/README.md

## Notes

- Type icons come from Lucide; the epic's Notes name one for each type.
- When a point is merged, the name that hover shows over the event's area (E01-REQ-17) must stay readable; its place is the builder's choice.
- Decision: 2026-12-30 — a selected event does not merge with neighbouring states (E01-REQ-69).
- Decision: 2026-12-30 — if a neighbouring state's name finds no free side next to the selected event's name, it disappears until the selection clears. If the selected event's area covers the area of a neighbouring state, the map does nothing special either.
- Decision: 2026-12-30 — the maintainer approved this ticket.
