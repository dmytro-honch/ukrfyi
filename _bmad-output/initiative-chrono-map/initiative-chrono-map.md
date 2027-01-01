---
type: initiative
title: "Chronological Map of Ukraine"
sources:
  - _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md
companions:
  - _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md
  - _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md
risk: medium
status: in-progress
---

# Chronological Map of Ukraine

## Description

A chronological map that gives the history of Ukraine its context, for anyone interested in it. Part 1 is the timeline map; Part 2 is an unlinked form through which verified authors contribute content.

## Outcome

Visitors understand Ukrainian history in its chronological context. The success measure is not defined yet (OQ-5).

## Capabilities

| ID | Capability | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Map of events: see events on the map and read about them | E01 | OQ-5 |
| CAP-2 | Time navigation: choose an era and move through time | E02 | OQ-5 |
| CAP-3 | Finding events: list and filter events | E03 | OQ-5 |
| CAP-4 | Shareable views in three languages: open the same view from a link | E04 | OQ-5 |
| CAP-5 | Author contribution: create and edit events through the form | E05 | OQ-5 |

## Invariants

- **INV-1 — Reviewed content:** The product shall publish content only from the `main` branch, through pull requests that the maintainer approves.
- **INV-2 — No exposed secrets:** The frontend and the repository shall not contain tokens or secrets.
- **INV-3 — Verified authors:** IF a submission does not come from a verified author, THEN the intake service shall reject it.
- **INV-4 — Addressable view:** The app shall keep the language, the selected date, which sets the era, the filters and the selected event in the URL.
- **INV-5 — Translatable interface:** The app shall take every interface string from translation resources.
- **INV-6 — Translated before publishing:** IF a content item lacks a translation in a supported language, THEN the maintainer shall keep the item out of `main`.

## Done when

- A published event from JSON shows on the deployed map and opens its article (E01).
- In each era the buttons move the date by that era's step and the map follows (E02).
- A filter changes the list and the map in the same way (E03).
- A copied link shows the same view in another browser, in each of the three languages, and a link to an event shows its title in the preview (E04).
- An event created in the form appears on the site after translation and merge (E05).

## Boundaries

- Non-goal: visitor accounts and comments, ever.
- Non-goal: search and the design's buttons without a defined function, in the first release.
- Touch point: OpenFreeMap — base map tiles; owner: epic-map-with-events.
- Touch point: GitHub Pages — hosting; owner: epic-map-with-events.

## References

- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section Epic map
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md

## Notes

- Decision: 2026-12-29 — OQ-3 is settled in PRD 1.9.0: on a phone the event list and the article open and close with buttons, without swipes. The rules are in E01 and E03 of the PRD.
- Open question: OQ-5 — what must be true after release to call it a success, and how is it measured? Owner: maintainer. Needed before release.
- Decision: 2026-12-31 — the PRD needs an update, after the UX designer has answered the open question in E01: overlapping events merge (E01), authors set the colours of points and areas (E01, E03, E05), one event can cover several separate territories (E01, E05), and the form shows the author the map at the date of the event being added (E05). AD-18 and the event format follow the PRD.
- Decision: 2026-12-30 — PRD 1.10.0 has the merging of events and the separate colours of points and areas; authors choose only the colour of areas. It also has several separate territories of one event (E01, E05), and the map in the form (E05). An event can last for a range of dates, so the form gets a small timeline. This completes the PRD update that the decision above asks for.
