---
title: "Chronological Map of Ukraine"
template: prd
label: "Initiative PRD"
version: 1.11.0
status: final
created: "2026-12-28"
updated: "2026-12-31"
sources:
  - ../../../AGENTS.md
  - ../../../design/figma/README.md
  - ../../../design/figma/view@2x.png
---

# Chronological Map of Ukraine

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)
- [Assumptions](#assumptions)

## Problem and users

For the maintainer, architects and coding agents. Builds on [AGENTS.md](../../../AGENTS.md) and the [design snapshot](../../../design/figma/README.md).

It is hard to understand the history of Ukraine without its chronological context, so very few people understand it well. This product is a chronological map that gives that context. It is for anyone interested in Ukrainian history.

Visitors arrive from external resources and through direct links.

It has two parts: the timeline map (Part 1) and a form for contributing content to it (Part 2). Verified authors write the content in Ukrainian. The maintainer translates it with AI.

## OKRs

Not defined yet. The maintainer will define what success means (OQ-5).

## Scope and non-goals

In the first release. It does not ship without all of these:

- A working map with a timeline at the bottom.
- Navigation by language, time and event through URL parameters.
- A contribution form that opens a GitHub pull request, with verification and server-side token injection.

Constraints:

- Interface in Ukrainian, English and Polish, open to more languages.
- A static frontend (React, TypeScript) on GitHub Pages with data in JSON files.
- A ready-made map: MapLibre with OpenFreeMap, which uses OpenStreetMap data (see the [architecture](../arch-spine-chrono-map/arch-spine-chrono-map.md)). It shows modern country borders and Ukraine's oblasts and cities as a quiet background to the history. Crimea is part of Ukraine. The Figma design is a guide, not a pixel-exact target.
- A simplified mobile version: the map fills the screen, and the list and the article open over it.
- Authors open the form at a separate address that nothing on the site links to.

Also in the first release: the event list and the filters.

Later:

- Search. It may be added.
- The other buttons in the design. Their functions are not defined yet.

Never: visitor accounts and comments.

## Invariants

- **INV-1 — Reviewed content:** The product shall publish content only from the `main` branch, through pull requests that the maintainer approves.
- **INV-2 — No exposed secrets:** The frontend and the repository shall not contain tokens or secrets.
- **INV-3 — Verified authors:** IF a submission does not come from a verified author, THEN the intake service shall reject it.
- **INV-4 — Addressable view:** The app shall keep the language, the selected date, which sets the era, the filters and the selected event in the URL.
- **INV-5 — Translatable interface:** The app shall take every interface string from translation resources.
- **INV-6 — Translated before publishing:** IF a content item lacks a translation in a supported language, THEN the maintainer shall keep the item out of `main`.

## Shared nouns and seams

| Noun | What it is | Record |
|---|---|---|
| Era | A named period, such as Prehistoric or Ancient, with a from and to date | JSON |
| Event | Something with a time span, one or more types in order, a place and general information, optionally with images. A state, such as the Hetmanate, is an event | JSON |
| Event type | Scientific, cultural, military, social, economic, notable people, states. Also a map-only type for neighbouring states | JSON |
| Dated entry | What an event's article says at a specific date | JSON |
| Map shape | Where an event appears on the map | JSON |
| Selected date | The date the visitor is looking at | Page state, URL |
| Submission | Content an author sends. States: received, pull request into the translation branch, translated, merged into `main` | Intake service, then GitHub |

A map shape is a point or an area. Every event has at least one point; an area is optional. At one date an event can cover several separate areas, for example a state with an exclave; they share the event's point, area colour and softness. Map shapes can change over time. An area's edge has a softness from 0 (sharp border) to 4 (very blurred).

The colour of a point shows the event's type and always comes with the type's icon; a neighbouring state is a plain grey point. The colour of an area shows which event or state it is: the author chooses it from a palette of muted colours, and it stays the same when the area changes over time.

A map-only event gives context, for example a neighbouring state. It shows only on the map: a visitor cannot select it, filters do not hide it, and it does not appear in the event list, on the timeline or in an article.

Dates from 15 October 1582 use the Gregorian calendar. Earlier dates stay as the sources give them. A source is optional for an event; authors are expected to give sources.

Eras and their timeline steps:

| Era | From | To | Step, years |
|---|---|---|---|
| Prehistoric | 10000 BCE | ~750 BCE | 1000 |
| Ancient | ~750 BCE | 375 CE | 100 |
| Medieval | ~375 | ~1500 | 25 |
| Early Modern | ~1500 | ~1800 | 10 |
| Modern | ~1800 | 1991 | 5 (may change) |
| Contemporary | 1991 | present | 1 |

## Journeys

- **UJ-1 Visitor:**
  1. Arrives from an external resource or a direct link (E04).
  2. Picks an era, which sets the timeline range and the event list (E02, E03).
  3. Moves the selected date with the buttons above the timeline (E02).
  4. Sees on the map everything happening at that date (E01).
  5. Optionally picks an event from the list, sees its span on the timeline and reads its article for the selected date (E03, E02, E01).
- **UJ-2 Author:** opens the unlinked form address, enters the personal token the maintainer issued, and creates or edits an event (E05). The intake service opens a separate pull request for the submission into the translation branch (for example `translate`). The maintainer translates the content in that pull request, merges it, and then merges the translation branch into `main`.

```mermaid
flowchart LR
  A[Verified author] --> F[Form]
  F --> S[Intake service: check author token, add GitHub token]
  S --> T[Pull request into translation branch]
  T --> R[Maintainer translates in the pull request]
  R --> B[Translation branch]
  B -->|maintainer approves| M[main]
  M --> P[GitHub Pages]
```

## Capabilities Matrix

OKRs are not defined yet (OQ-5).

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 **Map of events** | See events on the map and read about them | E01 | OQ-5 |
| CAP-2 **Time navigation** | Choose an era and move through time | E02 | OQ-5 |
| CAP-3 **Finding events** | List and filter events | E03 | OQ-5 |
| CAP-4 **Shareable views in three languages** | Open the same view from a link | E04 | OQ-5 |
| CAP-5 **Author contribution** | Create and edit events through the form | E05 | OQ-5 |

## Epic map

E01 comes first: it tests the map solution and the data format, which the other epics depend on. Its first version uses a few clearly fake test events and deploys to GitHub Pages.

### E01: Map with events
Owns CAP-1. A visitor sees on the map everything happening at the selected date and reads about an event.
Done when: a published event from JSON shows on the deployed map and opens its article.
Needs: nothing.

Saved for this epic:
- With no event selected, the map shows everything happening at the selected date.
- "At the selected date" means every event that overlaps the period from the selected date to the next timeline step. With 1650 selected and a 10-year step, that is 1650-1659.
- Dates can be more precise than a year (month and day) in the data and the article.
- An event shows as a point, or as a point with one or more separate areas. When there is no newer data for a date, the map keeps the older data. When there is an update, the map shows the update.
- With an event selected, an article on the right describes it at the selected date. If there is no data for that date, it shows the general information about the event.
- A state is an event: its borders, description and main changes follow the selected date.
- Map-only events show on the map and cannot be selected. Their borders follow the selected date, also while an event is selected.
- States and neighbouring states always show their name on the map, unless they are merged with other events. Other events show it on hover, when selected, or under a merged icon.
- An article can contain images, each with a caption, an author, a source and a license.
- Opening an event selects it, and closing its article clears the selection: its span leaves the timeline and the map again shows everything at the selected date.
- A close button (✕) in the article's header closes it on every screen size. The header stays visible while the text scrolls. `Esc` also closes the article. Clicking an empty part of the map does not.
- Picking an event that does not exist at the selected date moves the selected date to the timeline step that contains the event's start. With a 10-year step, an event that starts in 1648 moves the date to 1640.
- While an event is selected, the map hides the other events, except neighbouring states, and shows an "Unselect" button ("Зняти вибір") near the bottom of its visible part, on every screen size. The button, or clicking the selected event on the map again, clears the selection and closes the article.
- An event's point has the colour and the icon of its first type that the filters do not hide. Its area has the colour its author chose, whatever the filters hide.
- Hovering over a point highlights the area of the same event.
- When the points of several events overlap at the current zoom, the map shows one icon in their place, with the icons of their types and the number of events. Names of states and neighbouring states that overlap merge their events too. Areas do not merge.
- Zooming in separates merged events again.
- A merged icon shows the names of up to three of its events, states first. Names of ordinary events appear only where there is room.
- Clicking a merged icon zooms in until its events separate. When all its events are within 10 km of each other, it shows a list of them instead: on hover, and a click keeps the list open. Picking an event in the list opens its article.
- Map-only events in that list are grey and cannot be selected.
- On a phone that list opens as a panel at the bottom, in the place of the article.
- On a phone the article opens as a panel at the bottom, collapsed to its title, date and first lines. A button (⌃ / ⌄) or a tap on the header expands and collapses it; there are no swipe gestures. The browser's Back button closes the article.
- On a phone the date buttons and the timeline stay visible below the article, collapsed or expanded.

### E02: Timeline and eras
Owns CAP-2. A visitor chooses an era and moves through time.
Done when: in each era the buttons move the date by that era's step and the map follows.
Needs: E01.

Saved for this epic:
- The timeline is at the bottom. A selector at the top chooses the era, which changes the timeline's from and to dates and the event list.
- The timeline only informs, on every device. Only the left and right buttons above it change the date; holding a button keeps moving it.
- The timeline shows the whole era. It always shows the from and to dates and the selected date, and only as many other dates as fit the screen width.
- Two flags on the timeline mark a period. Without a period filter they stand at the from and to dates of the era. A period filter (E03) moves them to its own dates, and the timeline is darker outside the period.
- Choosing another era opens its first date, clears the selection and closes the article.
- At the end of an era the buttons go on to the neighbouring era. A selected event that lasts into that era stays selected.
- With an event selected, the buttons move only through the dates of that event.
- A button that cannot move is inactive. Hovering over it or pressing it shows why.
- Steps count from the start of the era. In the Ancient era they are 750, 650 … 50 BCE, then 50, 150, 250 and 350 CE.
- A link with a date between two steps opens the earlier step: with a 10-year step, 1655 opens 1650.
- A link to an event with a date at which the event does not exist opens the map at that date, with a message instead of the article.
- The URL has no separate era: the selected date sets it.
- A selected event shows its span on the timeline. Without a selected event, events do not show on the timeline.
- A crosshair marks the current date.
- With an event selected, the selected date and its crosshair have the colour of the event's point (see E01).
- Each era has its own step (see the era table). The design shows 100-year dates in the prehistoric era by mistake: the step there is 1000 years and the visitor cannot move by 100.

### E03: Event list and filters
Owns CAP-3. A visitor finds an event and narrows what is listed.
Done when: a filter changes the list and the map in the same way.
Needs: E01, E02.

Saved for this epic:
- The list is under the era selector. Picking an event highlights it on the timeline.
- An icon at the top hides the list.
- The filter opens above the list. It filters events by type and by a from and to period.
- Filters apply to the list and to the map.
- The list and the filters use the same type colours and icons as the points on the map. The colours of areas do not appear there.
- Map-only events are not in the list, and filters do not hide them on the map.
- Clicking the selected event in the list again clears the selection and closes its article.
- On a phone the era selector, the list and the filters start closed. The list and filter buttons, to the right of the era selector, open and close them.
- On a phone the list opens at full width between the top row and the date buttons. The filter button opens the same panel with the filters above the list.
- On a phone, picking an event closes the list and shows the collapsed article. A list opened while an article is open covers it; closing the list shows the article again.
- The filter button shows a mark while any filter is active.
- A filter that hides the selected event clears the selection and closes the article, as changing the era does (E02).

### E04: Direct links and languages
Owns CAP-4. A link opens the same language, era, filters, date and event for whoever follows it.
Done when: a copied link shows the same view in another browser, in each of the three languages, and a link to an event shows the event's title in its preview.
Needs: E01, E02, E03.

### E05: Contribution form
Owns CAP-5. A verified author submits content that arrives as a pull request into the translation branch.
Done when: an event created in the form appears on the site after translation and merge.
Needs: E01 (data format).

Saved for this epic:
- The form creates new events and edits existing ones, working with their JSON.
- The author sets the event's point. The author can also draw its area, or several separate areas for the same date; that field is optional, because drawing can cause problems. For the areas of one date the author chooses how blurred their edge is, from 0 to 4. For an event with an area the author also chooses one area colour from the palette. The author does not choose the colour of the point: it follows from the event's types.
- While the author adds or edits an event, the form shows the map at the event's date, with the events and areas already published for that date.
- An event can last for a range of dates. A small timeline in the form covers that range, and the author moves along it to see the map at each date. How it looks and works is decided when E05 is designed.
- The author can add images. An image stays private until its event is in `main`.
- The maintainer gives each author a personal token and can revoke it.

## Deferred decisions and risks

| ID | Question | Owner | Needed by |
|---|---|---|---|
| OQ-5 **Success measure** | What must be true after release to call it a success, and how is it measured? The maintainer will define this. | Maintainer | Before release |

Settled on 2026-12-29:

- **OQ-1 Intake service:** a Cloudflare Worker.
- **OQ-2 Map solution:** MapLibre with OpenFreeMap.
- **OQ-3 Mobile panels:** the list and the article open and close with buttons, without swipes; the rules are in E01 and E03.
- **OQ-4 Author verification:** a personal token that the maintainer issues and can revoke.
- **OQ-6 Event without a shape:** not allowed; every event has at least one point.

Settled on 2026-12-30: overlapping events merge (E01), points and areas have separate colours (E01, E02, E03, E05), one event can cover several separate areas at one date (E01, E05), and the form shows the map across the event's dates with a small timeline (E05).

Settled on 2026-12-31: the selected date sets the era, so the URL has no separate era (INV-4, E02). The flags of the timeline stand at the ends of the era while no period filter is set (E02, E03). The years of the eras stay as they are. The rules for the date buttons and for dates in links are in E02.

**Risks**

- **Unlinked form address:** an unlinked address does not protect the form, because anyone who learns it can submit. The intake service accepts a submission only with a valid author token. If a token leaks, the maintainer revokes it.
- **Ready-made map:** OpenFreeMap gives no availability guarantee. Events, the timeline and articles keep working without it, and the same map data can be self-hosted.
- **One translator:** every item waits for the maintainer to translate it before publication, and a new language needs all published content translated first.

## Assumptions

Inferred during drafting and accepted only as part of a general approval. Confirm each one when its epic is refined.

- **Nouns:** the shared nouns table, including dated entries and map shapes.
- **Order:** E01 comes first, with fake test events and a GitHub Pages deploy.
- **Done when:** the completion check of E01 to E05.
- **Date precision (E01):** data and articles can hold month and day.
- **Timing:** when OQ-5 (success measure) is needed.
- **Translator risk:** the "One translator" risk.
