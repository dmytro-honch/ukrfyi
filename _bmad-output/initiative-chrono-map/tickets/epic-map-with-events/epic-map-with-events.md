---
type: epic
title: "Map with events"
parent: initiative-chrono-map
covers: [CAP-1]
okrs: []
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6]
sources:
  - _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md
  - _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md
  - _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md
companions:
  - design/mobile/README.md
  - _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md
after: []
refined: true
status: done
risk: high
---

# Map with events

## Description

The first working version of the site: a map of Ukraine that shows the events of a selected date and an article about each event. It tests the map solution and the event format, which every other epic depends on. Its content is a few clearly fake test events.

## Outcome

A visitor sees on the map everything happening at the selected date and reads about an event.

## Invariants

- **INV-1 — Reviewed content:** The product shall publish content only from the `main` branch, through pull requests that the maintainer approves.
- **INV-2 — No exposed secrets:** The frontend and the repository shall not contain tokens or secrets.
- **INV-4 — Addressable view:** The app shall keep the language, the selected date, which sets the era, the filters and the selected event in the URL.
- **INV-5 — Translatable interface:** The app shall take every interface string from translation resources.
- **INV-6 — Translated before publishing:** IF a content item lacks a translation in a supported language, THEN the maintainer shall keep the item out of `main`.

## Requirements

Base map

- **E01-REQ-01 — Base map:** The map shall show modern country borders, Ukraine's oblast borders and cities as a background quieter than the events.
- **E01-REQ-02 — Crimea:** The map shall show Crimea as part of Ukraine, with the ordinary oblast border at Perekop.
- **E01-REQ-03 — Place names:** The map shall label places in the interface language: Ukrainian, English or Polish.
- **E01-REQ-04 — Credits:** The map shall credit geoBoundaries and OpenStreetMap.
- **E01-REQ-05 — Base map failure:** IF the base map does not load, THEN the app shall show the events and Ukraine's territory on a plain background.

Content and publishing

- **E01-REQ-06 — Validation:** IF an event file breaks a validation rule of the epic design, THEN the content check shall fail the pull request.
- **E01-REQ-07 — Deployment:** WHEN a pull request merges into `main`, GitHub Actions shall deploy the site to `ukr.fyi`.
- **E01-REQ-08 — Test notice:** WHILE the site holds test content, the app shall show a "test data" notice.
- **E01-REQ-09 — No indexing:** WHILE the site holds test content, every page shall ask search engines not to index it.

Events at a date

- **E01-REQ-10 — Date from the URL:** WHEN a visitor opens a link with a date, the app shall use that date as the selected date.
- **E01-REQ-11 — Default date:** IF the URL has neither a date nor an event, THEN the app shall use a fixed default date.
- **E01-REQ-12 — Events shown:** WHILE no event is selected, the map shall show every event that overlaps the period from the selected date up to, but not including, the next step of the era.
- **E01-REQ-13 — Point:** The map shall show each event as a point in the colour of its first type that the filters do not hide.
- **E01-REQ-31 — Area:** WHERE the current shape has an area, the map shall show the area with the point.
- **E01-REQ-14 — Current shape:** The map shall draw the latest shape of an event or a neighbouring state that starts before the step ends, in place of its earlier shapes.
- **E01-REQ-15 — Soft edge:** The map shall draw an area's edge by its softness, from a sharp line at 0 to a very blurred edge at 4.
- **E01-REQ-16 — State names:** The map shall always show the names of states and neighbouring states.
- **E01-REQ-17 — Name on hover:** WHEN a visitor hovers over any other event, the map shall show its name.
- **E01-REQ-32 — Name when selected:** WHILE an event is selected, the map shall show its name.
- **E01-REQ-18 — Era failure:** IF the era file does not load, THEN the app shall show a message with a retry button.

Article

- **E01-REQ-19 — Open an event:** WHEN a visitor picks an event on the map, the app shall open its article.
- **E01-REQ-20 — Event in the URL:** WHEN a visitor picks an event, the app shall put the event in the URL.
- **E01-REQ-21 — Overlapping events:** WHEN several events lie under one click, the app shall pick the nearest point, then the smallest area.
- **E01-REQ-22 — Map-only events:** IF a visitor clicks a map-only event, THEN the app shall leave the selection unchanged.
- **E01-REQ-23 — Article at a date:** The article shall show, in date order, every entry that overlaps the step.
- **E01-REQ-24 — General description:** IF no entry overlaps the step, THEN the article shall show the event's general description.
- **E01-REQ-25 — Images:** The article shall show each image with its caption, author, source and license.
- **E01-REQ-26 — Event page:** WHEN a visitor opens an event's own address, the app shall show the map with that event's article open.
- **E01-REQ-42 — Event link without a date:** IF a link names an event and no date, THEN the app shall select the step that contains the event's start.
- **E01-REQ-27 — Article failure:** IF an article does not load, THEN the app shall show a message with a retry button.
- **E01-REQ-28 — Unknown event:** IF a link names an unknown event, THEN the app shall show the map with a message that the event does not exist.

Selection and closing

- **E01-REQ-33 — Others hidden:** WHILE an event is selected, the map shall hide every other event except the neighbouring states that overlap the step.
- **E01-REQ-34 — Unselect button:** WHILE an event is selected, the map shall show an "Unselect" button near the bottom of its visible part.
- **E01-REQ-35 — Clear the selection:** WHEN a visitor presses "Unselect" or clicks the selected event on the map again, the app shall clear the selection.
- **E01-REQ-36 — Close the article:** WHEN a visitor presses the ✕ button in the article's header or the `Esc` key, the app shall close the article.
- **E01-REQ-37 — Closing clears:** WHEN the article closes, the app shall clear the selection.
- **E01-REQ-38 — Clearing closes:** WHEN the selection clears, the app shall close the article.
- **E01-REQ-39 — Event leaves the URL:** WHEN the selection clears, the app shall remove the event from the URL.
- **E01-REQ-40 — Fixed header:** WHILE the article's text scrolls, its header shall stay visible.
- **E01-REQ-41 — Empty map click:** IF a visitor clicks an empty part of the map, THEN the app shall leave the selection unchanged.
- **E01-REQ-43 — Event outside the date:** WHEN a visitor picks an event that does not exist at the selected date, the app shall move the selected date to the step that contains the event's start.

Phone

- **E01-REQ-29 — Map on a phone:** WHILE the screen is phone width, the map shall fill the screen.
- **E01-REQ-30 — Article on a phone:** WHILE the screen is phone width, the article shall open as a panel at the bottom, collapsed to its title, date and first lines.
- **E01-REQ-44 — Expand and collapse:** WHEN a visitor on a phone presses the ⌃ / ⌄ button or taps the article's header, the app shall expand or collapse the article.
- **E01-REQ-45 — No swipes:** The article panel shall not react to swipe gestures.
- **E01-REQ-46 — Back button:** WHEN a visitor on a phone presses the browser's Back button after picking an event, the app shall close the article.

Merging

- **E01-REQ-47 — Merged points:** WHILE the points of several events overlap at the current zoom, the map shall show one icon with their number in place of those points.
- **E01-REQ-48 — Separate again:** WHEN a visitor zooms in until the points no longer overlap, the map shall show each point again.
- **E01-REQ-49 — Click on a merged icon:** WHEN a visitor clicks a merged icon and any two of its events are more than 10 km apart, the map shall zoom in to its events.
- **E01-REQ-50 — Events in one place:** WHILE the pointer is over a merged icon whose events are all within 10 km of each other, or over its list, the map shall show a list of those events.
- **E01-REQ-51 — Keep the list open:** WHEN a visitor clicks such an icon, the map shall keep the list open with a ✕ button after the pointer leaves.
- **E01-REQ-52 — List by touch:** WHEN a visitor taps such an icon on a screen without hover, the map shall open the list as if it was clicked.
- **E01-REQ-53 — List on a phone:** WHILE the screen is phone width, the list shall open as a panel at the bottom, in the place of the article.
- **E01-REQ-54 — Close the list:** WHEN a visitor presses ✕ or `Esc`, clicks outside the open list, or clicks its icon again, the map shall close the list.
- **E01-REQ-55 — List before article:** IF the list and an article are both open, THEN one press of `Esc` shall close only the list.
- **E01-REQ-56 — Back closes the list:** WHEN a visitor on a phone presses the browser's Back button while the list is open, the app shall close the list.
- **E01-REQ-57 — Icon gone:** WHEN the zoom, the date or a filter removes the merged icon, the map shall close its list.
- **E01-REQ-58 — Pick from the list:** WHEN a visitor picks an event in the list, the app shall close the list and open the event's article.
- **E01-REQ-59 — List rows:** The list shall show each event's type icons, name and dates.
- **E01-REQ-60 — Map-only events in the list:** The list shall show map-only events in grey, without a way to select them.
- **E01-REQ-61 — Look of a merged icon:** The merged icon shall be a dark capsule with the icons of up to three different types of its events, or two at phone width, followed by the number of events.
- **E01-REQ-62 — Merged names:** The map shall show the names of up to three events under their merged icon, except a name that E01-REQ-68 leaves out.
- **E01-REQ-63 — Show more:** WHEN a visitor presses "show N more" under the names of a merged icon with more than three events, the map shall open the full list.
- **E01-REQ-64 — Overlapping names:** IF the names of two states or neighbouring states overlap and moving a name to another side of its point does not help, THEN the map shall merge those events.
- **E01-REQ-65 — Type icon:** The map shall show each point with the icon of the type that gives the point its colour, except a neighbouring state, which stays a plain point.
- **E01-REQ-66 — Point and its area:** WHEN a visitor hovers over a point, the map shall highlight the area of the same event.
- **E01-REQ-67 — Area colour:** The map shall draw every area of an event in the palette colour that its author chose.
- **E01-REQ-68 — No room for a name:** IF the name of an ordinary event under a merged icon would cover another name, THEN the map shall leave that name out.
- **E01-REQ-69 — Selected event stays single:** WHILE an event is selected, the map shall not merge its point with other points.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants |
| --- | --- | --- | --- |
| **S1** | A visitor opens the deployed site and sees test events as points at a date | E01-REQ-01 to E01-REQ-13, E01-REQ-18, E01-REQ-29 | INV-1, INV-2, INV-4, INV-5, INV-6 |
| **S2** | A visitor sees states and areas change with the date | E01-REQ-14 to E01-REQ-17, E01-REQ-31, E01-REQ-67 | INV-6 |
| **S3** | A visitor picks an event, reads its article and closes it | E01-REQ-19 to E01-REQ-28, E01-REQ-30, E01-REQ-32 to E01-REQ-46 | INV-4, INV-5, INV-6 |
| **S4** | A visitor sees overlapping events merged, and zooms in to tell them apart | E01-REQ-47 to E01-REQ-49, E01-REQ-61, E01-REQ-62, E01-REQ-64 to E01-REQ-66, E01-REQ-68, E01-REQ-69 | INV-5 |
| **S5** | A visitor opens an event from the list of events in one place | E01-REQ-50 to E01-REQ-60, E01-REQ-63 | INV-5 |

## Done when

- A published test event from JSON shows on the map at `ukr.fyi` and opens its article.
- Links with two different dates show the matching events, shapes and article text.
- Crimea shows as part of Ukraine in Ukrainian, English and Polish.
- At phone width an article opens collapsed, expands, collapses and closes.
- Closing an article brings back every event of the selected date.
- With the base map blocked, events and articles still work.
- Test events that overlap when zoomed out merge into one icon with their number and separate when zoomed in.
- Test events within 10 km of each other open as a list, with a mouse and at phone width.

## Boundaries

- Non-goal: controls that change the date, and the timeline, including their place below the phone article; owner: epic-timeline-and-eras.
- Non-goal: the event list and filters; owner: epic-event-list-and-filters.
- Non-goal: the default language, links with invalid values and the preview image; owner: epic-direct-links-and-languages.
- Non-goal: uploading images and making them public; owner: epic-contribution-form.
- Non-goal: real historical content.
- Touch point: Cloudflare R2 — serves article images; upload owner: epic-contribution-form.

## References

- parent — _bmad-output/initiative-chrono-map/initiative-chrono-map.md, section Capabilities
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E01: Map with events
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-1 to AD-6, AD-8, AD-10, AD-12, AD-14)
- design — design/figma/README.md
- design — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/merged-icon-options.png (sketch of merged icons with made-up events; option Б is chosen)
- design — design/mobile/README.md (visual reference; the PRD wins where they differ)

## Notes

- Decision: 2026-12-29 — OQ-3 and closing the article are settled in PRD 1.9.0: buttons without swipes on a phone; ✕, `Esc` and "Unselect" on every screen size.
- Decision: 2026-12-29 — requirements reconciled with PRD 1.9.0 and the updated epic design (several types per event, AD-18); the split stays at three stories, because an event's address must work as soon as picking an event writes it to the URL.
- Decision: 2026-12-29 — steps count from the era's start (an event from 1648 falls in the 1640 step). A link date between two steps covers the time from that date to the next step. How steps cross 1 BCE and 1 CE stays with E02; test links avoid that range.
- Decision: 2026-12-29 — when a visitor arrives by a direct link to an event, Back leaves the site as usual; it closes the article only after the visitor picked the event on the site.
- Decision: 2026-12-29 — the article's text is 14px on a phone, as in the mobile prototype (the PRD does not say).
- Decision: 2026-12-29 — E02 shows the date buttons and the timeline below the phone article, clears the event's span and colours the selected date, because these controls do not exist in E01 (the PRD saves the first two under E01).
- Decision: 2026-12-29 — the first story deploys the site, so the riskiest path is proven first; the repository becomes public at that step.
- E01-REQ-43 cannot be reached by clicking in E01, because the map shows only events of the selected date. An automated test proves it here; the list in E03 uses it.
- Decision: 2026-12-29 — data and articles can hold month and day (PRD, Assumptions).
- Decision: 2026-12-29 — until E04, the site's root address opens in Ukrainian.
- Decision: 2026-12-30 — the colour of a point means the event's type and always comes with the type's icon; the same colours and icons serve the list, the filters and the timeline. The colour of an area means which event or state it is, and the author chooses it from a palette of muted colours. This replaces the earlier decision of the same day that authors colour points too.
- Decision: 2026-12-30 — the conflict about colours is settled: PRD 1.10.0 and AD-18 give points the colour of the type and areas a colour of their own, and the epic design adds that colour to the event format. Story 2 adds the colour together with the areas, so no placeholder is needed.
- Decision: 2026-12-30 — one event can cover several separate territories at the same date; story 2 adds this to the event format.
- Decision: 2026-12-30 — overlapping points and names merge, in a fourth story after the article, because a click on a merged icon builds on the clicks of story 3. Areas do not merge. In the PRD since version 1.10.0.
- Decision: 2026-12-31 — states and neighbouring states merge like other events when they overlap. From story 4 on, this is the exception to E01-REQ-16; story 2 still shows every state's name.
- Decision: 2026-12-31 — events in the same place at the same date show as a list on hover, and a click keeps the list open. The UX review then set "the same place" to mean within 10 km of each other.
- Decision: 2026-12-30 (UX) — the 10 km rule only decides what a click does. Zooming in by hand still separates such points (E01-REQ-48).
- Decision: 2026-12-30 (UX) — a merged icon is the capsule with type icons, option Б in `merged-icon-options.png`. Its events, in the names and in the list, go in this order: states, then neighbouring states, each from the largest area, then other events by start date. The type icons follow the same order.
- Decision: 2026-12-30 (UX) — names under a merged icon include ordinary events, which show no name while they stand alone. If the map gets crowded, keep only the names of states.
- Decision: 2026-12-30 (UX) — Back from an article opened from the list returns to the map, not to the list. The list is not in the URL. Closing the list by a click on the empty map does not break E01-REQ-41, because the selection stays.
- Type icons come from Lucide, like two icons in `design/icons/`. The type icons drawn in Figma exist here only as a picture. The sketch uses atom (science), drama (culture), swords (military), users (social), coins (economy), user (people) and landmark (state).
- Decision: 2026-12-30 — a neighbouring state has no type icon: it is a plain grey point on the map. In a merged icon and in the list a grey dot stands in the place of its icon.
- Decision: 2026-12-30 (architect) — merging by the size of names (E01-REQ-64) is cheap: a few milliseconds, once for all zoom levels (AD-19). Only names of states and neighbouring states force merging. If names of ordinary events did too, merging would set off more merging: with 200 made-up events and the whole country in view, one icon took 84 of them instead of 36. That is why E01-REQ-68 leaves such names out when there is no room.
- Decision: 2026-12-30 (product owner) — the merging story is split in two. Story 4 merges and separates events and gives points icons; story 5 adds the list for events in one place. Each can be checked on its own, and the list has many rules of its own for mouse, touch, phone, `Esc` and Back.
- Decision: 2026-12-30 — a selected event does not merge with neighbouring states (E01-REQ-69), so its point can always be clicked to clear the selection. A neighbouring state's name that has no room beside it disappears; this is another exception to E01-REQ-16.
- Decision: 2026-12-31 — E02 changes two rules of this epic. A link date between two steps opens the earlier step (E02-REQ-17). A link to an event with a date at which it does not exist shows a message instead of the article (E02-REQ-18).
- Decision: 2026-12-31 — the maintainer closed this epic after its retrospective had accepted it.
