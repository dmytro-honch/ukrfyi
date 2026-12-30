---
id: 1
type: story
title: "Visitors see events on the map of Ukraine"
parent: epic-map-with-events
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-18, E01-REQ-29]
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6]
context: [_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md, design/mobile/index.html]
after: []
refined: true
hitl: true
risk: high
---

# Visitors see events on the map of Ukraine

## Description

The first working version of the site goes live at `ukr.fyi`. A visitor opens a link with a date and sees the events of that date as coloured points on a map of Ukraine. This story proves the two riskiest parts of the product first: the map itself and the event file format.

**What the visitor gets**

- A quiet modern map with Crimea as part of Ukraine, labelled in Ukrainian, English or Polish.
- The events of the date in the link. All events are clearly fake, and a notice says so.
- A page that still works when the base map is down, and on a phone.

**What the project gets**

- Event files that are checked in every pull request.
- A deployment that runs on every merge into `main`.

**What the maintainer does by hand**

- Finishes the GitHub settings: the source of GitHub Pages and the protection of `main`. The steps are in Notes.

## Requirements

Base map

- **E01-REQ-01 — Country borders:** The map shall show modern country borders.
- **E01-REQ-01 — Oblasts:** The map shall show the borders of Ukraine's 27 first-level units.
- **E01-REQ-01 — Cities:** The map shall show cities in Ukraine.
- **E01-REQ-01 — Quiet background:** The map shall draw event points above every base map layer.
- **E01-REQ-02 — Crimea:** The map shall fill Crimea with the same colour as the rest of Ukraine.
- **E01-REQ-02 — Perekop:** The map shall draw the border at Perekop in the same style as every other oblast border.
- **E01-REQ-03 — Place names:** The map shall label places in the language of the address.
- **E01-REQ-03 — Missing name:** IF a place has no name in that language, THEN the map shall not show the place's default name.
- **E01-REQ-04 — Credits:** The map shall credit geoBoundaries and OpenStreetMap.
- **E01-REQ-05 — Base map failure, events:** IF the base map does not load, THEN the app shall show the event points on a plain background.
- **E01-REQ-05 — Base map failure, territory:** IF the base map does not load, THEN the app shall show Ukraine's territory.

Content and publishing

- **E01-REQ-06 — Validation:** IF an event file breaks a validation rule of the epic design, THEN the content check shall fail the pull request.
- **E01-REQ-07 — Deployment:** WHEN a pull request merges into `main`, GitHub Actions shall deploy the site to `ukr.fyi`.
- **E01-REQ-08 — Test notice:** WHILE the site holds test content, the app shall show a "test data" notice in the language of the address.
- **E01-REQ-09 — No indexing:** WHILE the site holds test content, every page shall carry a `noindex` robots tag.

Events at a date

- **E01-REQ-10 — Date from the URL:** WHEN a visitor opens a link with a date, the app shall use that date as the selected date.
- **E01-REQ-11 — Default date:** IF the URL has neither a date nor an event, THEN the app shall use the fixed default date.
- **E01-REQ-12 — Events shown:** The map shall show every event that overlaps the period from the selected date up to, but not including, the next step of the era.
- **E01-REQ-12 — Events hidden:** IF an event does not overlap that period, THEN the map shall not show it.
- **E01-REQ-13 — Point:** The map shall show each event as a point in the colour of its first type that is not hidden.
- **E01-REQ-18 — Era failure:** IF the era file does not load, THEN the app shall show a message with a retry button.
- **E01-REQ-18 — Retry:** WHEN a visitor presses the retry button, the app shall request the era file again.

Phone

- **E01-REQ-29 — Map on a phone:** WHILE the screen is phone width, the map shall fill the screen.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Reviewed content), `INV-2` (No exposed secrets), `INV-4` (Addressable view), `INV-5` (Translatable interface), `INV-6` (Translated before publishing)
- Later in this epic: areas, shapes that change with the date, and event names on the map (story 2); picking an event, articles, event addresses and images (story 3). The event format and its validation already cover the fields for areas, entries and images.
- Other epics: controls that change the date or era (E02), filters (E03), a language switcher and links with invalid values (E04).
- Test content is clearly fake in all three languages and never plausible history.

## Verification

Dates below are in the Early Modern era, where a step is 10 years.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, 02 | Open the map, zoom to Perekop | Country borders, 27 units and cities show; Crimea has Ukraine's fill; the Perekop line matches other oblast borders | Browser test on the layers, plus a look at the screen |
| E01-REQ-03 | Open the same view in `uk`, `en`, `pl` | Labels follow the language, also in Crimea; no Russian default names | Browser test in each language |
| E01-REQ-04 | Open the map at desktop and phone width | Both credits are readable | Browser test |
| E01-REQ-05 | Block the tile address | Points and Ukraine's territory show on a plain background | Browser test with blocked requests |
| E01-REQ-06, INV-6 | One broken file per validation rule in the epic design, including a missing translation | Each file is rejected with a message that names the file and the rule | Automated test per rule |
| E01-REQ-06 | A pull request with a broken event file | The check fails and `main` does not accept the merge | Trial pull request, closed unmerged |
| E01-REQ-07 | Merge into `main` | The change is live at `https://ukr.fyi` | Actions run, then the live site |
| E01-REQ-08, 09 | Open the site in each language | The notice shows in that language; the HTML has `noindex`; `robots.txt` does not block the pages | Browser test, live site |
| E01-REQ-10 | Links with 1650 and 1700 | Each shows its own set of test events | Browser test, live site |
| E01-REQ-11, INV-4 | Open the root address | Ukrainian interface, default date, and that date in the URL | Browser test |
| E01-REQ-12 | Date 1650; events ending 1649-12-31, ending 1650, starting 1659-12-31, starting 1660 | Hidden, shown, shown, hidden | Unit test of the shared overlap function |
| E01-REQ-12 | Date 1655; events ending 1654, starting 1659, starting 1660 | Hidden, shown, hidden | Unit test of the shared overlap function |
| E01-REQ-12 | An event without an end that started before the date | Shown | Unit test of the shared overlap function |
| E01-REQ-13 | One test event of each of the eight types, and one with two types | Each point has the colour from the epic design; the last uses its first type | Browser test |
| E01-REQ-13 | An event with two types, the first one hidden | The colour of the second type | Unit test of the shared colour function |
| E01-REQ-18 | Block the era file, then unblock it and press retry | Message with a button, then the events | Browser test with blocked requests |
| E01-REQ-29 | Screens 360 and 390 px wide | The map fills the screen with no page scrolling | Browser test |
| INV-2 | Built site and full Git history | No tokens or secrets | Secret scan before the first deployment |
| INV-5 | All interface strings | Every key exists in `uk`, `en`, `pl` | Automated test |

Verify: On `https://ukr.fyi`, links with 1650 and 1700 show different test events, Crimea is part of Ukraine in all three languages, and events still show with the tile address blocked in the browser.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/epic-map-with-events.md, section Requirements
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md (AD-15, AD-17, AD-18), sections Story seam contracts, Data schema and migrations
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-1, AD-2, AD-3, AD-5, AD-6, AD-8, AD-10, AD-12), sections Consistency conventions, Stack, Structural seed and operations
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section Shared nouns and seams (eras and steps)
- design — design/figma/README.md
- design — design/figma/tokens/view.css
- design — design/mobile/README.md (visual reference)

## Notes

State on 2026-12-29: the repository is public, `main` accepts changes only through pull requests, and `ukr.fyi` serves GitHub Pages over HTTPS. Pages still publishes the repository's files from the `main` branch.

Maintainer steps, in this order, before this story's pull request merges:

1. Remove "Restrict updates" from the ruleset of `main`: it blocks merging for everyone who is not on the bypass list.
2. Set the source of GitHub Pages to GitHub Actions. Otherwise the site shows the repository's files instead of the app.
3. When the checks have run once in this story's pull request, make them required in the ruleset.
4. Read the result of the secret scan of the Git history.

- Extra check for the high risk: the maintainer looks at Crimea and Perekop on the live site at several zoom levels in all three languages, because a wrong border would be public.
- Decision: 2026-12-29 — the default date is 1650, until E02 and E04 decide.
- Decision: 2026-12-29 — addresses look like `/uk/?date=1650`, `/en/?date=1650` and `/pl/?date=1650`. When a link has no date, the app writes the default date into the URL. The era, the filters and the event join the URL in E02, E03 and story 3.
- Decision: 2026-12-29 — without an era in the URL, the date decides the era. A date on the border of two eras belongs to the later one, so 1500 is Early Modern. The approximate borders in the PRD's era table count as exact.
- Decision: 2026-12-29 — the map opens with all of Ukraine in view, on a wide screen and on a phone.
- Decision: 2026-12-29 — protecting `main` does not require an approving review, because GitHub does not let the author of a pull request approve it. The maintainer approves by merging.
