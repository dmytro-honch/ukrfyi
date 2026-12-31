---
id: 5
type: story
title: "Visitors open events that share one place"
parent: epic-map-with-events
covers: [E01-REQ-50, E01-REQ-51, E01-REQ-52, E01-REQ-53, E01-REQ-54, E01-REQ-55, E01-REQ-56, E01-REQ-57, E01-REQ-58, E01-REQ-59, E01-REQ-60, E01-REQ-63]
invariants: [INV-5]
context: [_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/merged-icon-options.png, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md]
after: [4]
refined: true
hitl: false
risk: low
---

# Visitors open events that share one place

## Description

Some events happen in the same town, so zooming in cannot usefully separate them. After this story such events open as a list, and a visitor picks one from it.

**What the visitor gets**

- A list of the events when the mouse is over a merged icon whose events are all within 10 km of each other.
- A list that stays open after a click or a tap, with a ✕ button.
- On a phone, the same list as a panel at the bottom, in the place of the article.
- "Show N more" under a merged icon with more than three events, which opens its full list.

## Requirements

Opening

- **E01-REQ-50 — List on hover:** WHILE the pointer is over a merged icon whose events are all within 10 km of each other, or over its list, the map shall show a list of those events.
- **E01-REQ-51 — Keep the list open:** WHEN a visitor clicks such an icon, the map shall keep the list open with a ✕ button after the pointer leaves.
- **E01-REQ-52 — List by touch:** WHEN a visitor taps such an icon on a screen without hover, the map shall open the list as if it was clicked.
- **E01-REQ-53 — List on a phone:** WHILE the screen is phone width, the list shall open as a panel at the bottom, in the place of the article.
- **E01-REQ-63 — Show more:** WHERE a merged icon has more than three events, the map shall show "show N more" under its names, with the number of events whose names are not shown.
- **E01-REQ-63 — Full list:** WHEN a visitor presses "show N more", the map shall keep the full list of that icon open, whatever the distance between its events.

Contents

- **E01-REQ-59 — List rows:** The list shall show the type icons, the name and the dates of each event.
- **E01-REQ-59 — Order:** The list shall order its events as the merged icon does.
- **E01-REQ-60 — Map-only events:** The list shall show map-only events in grey.
- **E01-REQ-60 — No selection:** IF a visitor clicks a map-only event in the list, THEN the app shall leave the selection unchanged.
- **E01-REQ-58 — Pick from the list:** WHEN a visitor picks an event in the list, the app shall close the list.
- **E01-REQ-58 — Article:** WHEN a visitor picks an event in the list, the app shall open that event's article.

Closing

- **E01-REQ-54 — Close the list:** WHEN a visitor presses ✕ or `Esc`, clicks outside the open list, or clicks its icon again, the map shall close the list.
- **E01-REQ-55 — List before article:** IF the list and an article are both open, THEN one press of `Esc` shall close only the list.
- **E01-REQ-56 — Back closes the list:** WHEN a visitor on a phone presses the browser's Back button while the list is open, the app shall close the list.
- **E01-REQ-57 — Icon gone:** WHEN the zoom, the date or a filter removes the merged icon, the map shall close its list.

## Invariants & Boundaries

- Binding invariants: `INV-5` (Translatable interface)
- Must not change: which events merge, zooming in on a click when events are more than 10 km apart, the ways to close an article, the selection when a visitor clicks an empty part of the map.
- The list is not in the address. Back from an article opened from the list returns to the map, not to the list.
- Other epics: the list of all events of an era (E03), controls that change the date (E02), filters (E03).

## Verification

The test events need: four or more events within 10 km of each other, two of them at exactly the same point, one with two types, and a neighbouring state among them; another icon with more than three events that are farther apart.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-50 | Mouse over the icon, onto the list, then away | The list shows, stays, disappears | Browser test |
| E01-REQ-51 | Click the icon, move the mouse away | The list stays, with ✕ | Browser test |
| E01-REQ-52, 53 | Tap the icon at 360 px with touch | The list opens as a panel at the bottom | Browser test with touch |
| E01-REQ-54 | ✕, `Esc`, a click outside, a click on the icon, each on an open list | The list closes each time | Browser test |
| E01-REQ-55 | List and article open, `Esc` twice | The list closes, then the article | Browser test |
| E01-REQ-56 | Phone width, open the list, Back; then list, pick an event, Back | The list closes and the page stays; the map shows without article and list | Browser test |
| E01-REQ-57 | Open list, zoom in until the icon separates; the events of the map change | The list closes both times | Browser test, component test |
| E01-REQ-58 | Pick an event that shares its exact point with another | The list closes, the article of the picked event opens | Browser test |
| E01-REQ-59 | An event with two types | Both type icons, the name and the dates, in the order of the merged icon | Browser test |
| E01-REQ-60 | Click the neighbouring state in the list | A grey row; nothing is selected and the list stays | Browser test |
| E01-REQ-63 | An icon with five events, three names shown; events farther than 10 km apart | "Show 2 more"; it opens a list of all five | Browser test |
| INV-5 | Open the list in `uk`, `en`, `pl` with 2 and 5 events | The heading and "show N more" in the language of the address, with the right plural form | Browser test in each language |

Verify: On `https://ukr.fyi`, the mouse over the icon of test events in one place shows their list, a click keeps it open, and picking an event opens its article, also at phone width.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/epic-map-with-events.md, sections Requirements, Notes
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-17, AD-19), section Component and state flows
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E01: Map with events
- design — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/merged-icon-options.png (the open list on the right)
- design — design/mobile/README.md
- design — design/figma/README.md

## Notes

- Dates and filters have no controls in E01, so for those causes E01-REQ-57 is proven by a test that changes the events of the map directly.
- "Show N more" can stand under three names or fewer, because names without room are left out (E01-REQ-68).
- Decision: 2026-12-30 — the maintainer approved this ticket.
