---
id: 2
type: story
title: "Visitors see states and areas change over time"
parent: epic-map-with-events
covers: [E01-REQ-14, E01-REQ-15, E01-REQ-16, E01-REQ-17, E01-REQ-31, E01-REQ-67]
invariants: [INV-6]
context: [_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md, design/figma/README.md, design/figma/tokens/view.css]
after: [1]
refined: true
hitl: false
risk: medium
---

# Visitors see states and areas change over time

## Description

Until now every event is only a point. After this story an event can also cover a territory, and that territory changes with the date in the link. This is what makes the map historical: the borders of a past state stand out over the quiet modern map.

**What the visitor gets**

- Territories in the colour their author chose, drawn together with the event's point. Two states next to each other look different.
- Different borders of the same state at different dates.
- Edges that show how certain a border is: from a sharp line to a wide blur, in five levels that the author chooses.
- Names of states and neighbouring states, always on the map. Any other event shows its name when the mouse is over it.

**What the project gets**

- One shared function that draws soft edges. The authors' form will use it later, so a preview there looks the same as the site.
- Fake test events with territories that change.

Areas and softness are already in the event format and its validation. The format still needs two changes: a shape must allow several territories instead of one, and an event with an area must name its colour.

## Requirements

Areas

- **E01-REQ-31 — Area with point:** WHERE the current shape has an area, the map shall show the area together with the event's point.
- **E01-REQ-67 — Area colour:** The map shall draw every area of an event in the palette colour named in the event file.
- **E01-REQ-67 — Colour over time:** WHEN the date changes the shape of an event, the map shall keep its area colour.
- **E01-REQ-67 — Colour check:** IF an event with an area has no area colour, has one outside the palette, or an event without areas has one, THEN the content check shall reject the event file.
- **E01-REQ-31 — Separate territories:** WHERE the current shape has several separate territories, the map shall show all of them.
- **E01-REQ-31 — Format:** The content check shall accept a shape with several separate territories under one softness.
- **E01-REQ-31 — Broken territory:** IF any territory of a shape is not a valid polygon, THEN the content check shall reject the event file.
- **E01-REQ-31 — Layer order:** The map shall draw event points above every area.
- **E01-REQ-31 — No area:** IF the current shape has no area, THEN the map shall show only the event's point.
- **E01-REQ-31 — Without the base map:** IF the base map does not load, THEN the map shall still show the areas.

Shape at a date

- **E01-REQ-14 — Current shape:** The map shall draw the latest shape of an event or a neighbouring state that starts before the step ends.
- **E01-REQ-14 — Earlier shapes:** The map shall not draw any earlier shape of the same event.
- **E01-REQ-14 — No newer shape:** IF no newer shape starts before the step ends, THEN the map shall keep the older shape while the event lasts.

Soft edge

- **E01-REQ-15 — Sharp edge:** WHERE the softness is 0, the map shall draw the area's edge as a sharp border line.
- **E01-REQ-15 — Blurred edge:** WHERE the softness is 1 to 4, the map shall fade the area's edge without a border line.
- **E01-REQ-15 — Five levels:** The map shall draw a wider fade for each higher softness of the same area.
- **E01-REQ-15 — Size of the area:** The map shall draw a wider fade for the larger of two areas with the same softness from 1 to 4.

Names

- **E01-REQ-16 — State names:** The map shall show the name of every state and neighbouring state on the map at every zoom level.
- **E01-REQ-16 — Names win:** IF a state's name and another label need the same place, THEN the map shall still show the state's name.
- **E01-REQ-16 — Without the base map:** IF the base map does not load, THEN the map shall still show the names of states and neighbouring states.
- **E01-REQ-17 — Name on hover:** WHEN a visitor hovers over the point or the area of any other event, the map shall show that event's name.
- **E01-REQ-17 — Hover ends:** WHEN the pointer leaves the event, the map shall hide that name.
- **E01-REQ-17 — Overlapping events:** WHEN several such events lie under the pointer, the map shall show the name of one: the nearest point, then the smallest area.

## Invariants & Boundaries

- Binding invariants: `INV-6` (Translated before publishing)
- Must not change: which events a date shows, the colour of each point, Crimea and Perekop on the base map, the credits, the test notice.
- Later in this epic (story 3): picking an event, the name of a selected event, and hiding the others. A touch screen has no hover, so until story 3 a phone shows only the names of states and neighbouring states.
- Later in this epic (story 4): merging points and names that overlap. Until then the names of two states can overlap, and both stay on the map.
- Other epics: controls that change the date (E02), filters (E03), drawing an area and choosing its colour in the form (E05).
- Test content is clearly fake in all three languages, and its territories do not follow any real historical border.

## Verification

Dates are in the Early Modern era, where a step is 10 years. The test events need: a state and a neighbouring state that each have one area from 1650 and a different one from 1700; five areas of the same size, one for each softness; a small and a large area with the same softness; an event with only a point; an event with two separate territories. The state and the neighbouring state have different area colours.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-31 | An event with an area and one without | The area in its own colour, the point on top in the colour of its type; only a point | Browser test |
| E01-REQ-31 | An event with two separate territories | Both show in the event's area colour, with one point | Browser test |
| E01-REQ-67 | The test state and the neighbouring state at 1650 and 1700 | Areas in two different colours; each keeps its colour at both dates | Browser test |
| E01-REQ-67 | Event files with an area and no colour, an unknown colour, a colour without an area | Rejected with a message that names the file and the rule | Automated test |
| E01-REQ-31 | Event files with two valid territories, and with one of the two broken | Accepted; rejected with a message that names the file and the rule | Automated test |
| E01-REQ-14 | Links with 1650 and 1700 | The test state and the neighbouring state each show one area, different at the two dates | Browser test, live site |
| E01-REQ-14 | Date 1650; a second shape from 1659-12-31, then from 1660 | The second shape; the first shape | Unit test of the shared shape function |
| E01-REQ-14 | Date 1690; the newest shape is from 1650 | The shape from 1650 | Unit test of the shared shape function |
| E01-REQ-15 | One area at softness 0 to 4 | A border line at 0; a fade that gets wider at each level from 1 to 4 | Unit test of the shared soft-edge function |
| E01-REQ-15 | A small and a large area with the same softness | The large area has the wider fade | Unit test of the shared soft-edge function |
| E01-REQ-15 | The five test areas side by side, zoomed out and in | Five edges that a person can tell apart, without visible bands | A look at the screen |
| E01-REQ-16, INV-6 | Open the map in `uk`, `en`, `pl` | The names of both states, in the language of the address | Browser test in each language |
| E01-REQ-16 | Zoom levels 3 to 10 with the state's point in view; the point close to a city | The state's name shows at every level | Browser test |
| E01-REQ-17 | Move the mouse over a point, over an area, then away | The name shows, shows, disappears | Browser test |
| E01-REQ-17 | Mouse over a small area that lies inside a larger one | The name of the event with the small area | Browser test |
| E01-REQ-17 | Mouse over an event's area that lies inside a state | The event's name, next to the state's permanent name | Browser test |
| E01-REQ-16, 31 | Block the address of the base map | Areas, points and the names of states show on a plain background | Browser test with blocked requests |

Verify: On `https://ukr.fyi`, links with 1650 and 1700 show the test state with different borders, the same area colour and its name, the five test areas have visibly different edges, and the mouse over any other test event shows its name.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/epic-map-with-events.md, section Requirements
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-16, AD-17, AD-18), sections Codebase grounding, Story seam contracts, Component and state flows
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-2, AD-4, AD-10)
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E01: Map with events
- design — design/figma/README.md
- design — design/figma/tokens/view.css (one blurred area: `--color-culture-area`, `--blur-culture-area`)

## Notes

- The fonts of the map's labels come from the same address as the base map. When that address is blocked, labels drawn the current way disappear, so the names of states need another source for their letters.
- The design shows one blurred area, half transparent, with oblast borders visible through it. Its yellow is not one of the current event colours. The design has no event name on the map, so the look of the names is the builder's choice.
- Exact edge widths and line widths are the builder's choice (epic design, Deferred).
- Decision: 2026-12-30 — a state's name stands at the event's point.
- Decision: 2026-12-30 — the builder chooses whether hover follows the exact area or includes its blurred edge, whichever is simpler. Tests hover well inside an area.
- Decision: 2026-12-30 — hover uses the epic's rule for overlapping clicks, but skips states and neighbouring states, because their names already show.
- Decision: 2026-12-30 — areas get their own colour in this story, not a placeholder. It replaces the earlier decision to keep the colours the app has now. Points keep the colour of their type.
- The palette's names are the contract. Its values and the transparency of areas can change after a look at the screen.
- Decision: 2026-12-30 — one event can cover several separate territories at the same date, for example a state with an exclave. They share the shape's point and softness. The builder updates the event format in the epic design together with the code.
- Decision: 2026-12-30 — the maintainer approved this ticket.
