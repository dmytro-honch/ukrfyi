---
title: "E01 Map with Events"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: final
created: "2026-12-29"
updated: "2026-12-29"
sources:
  - ../../../prd-chrono-map/prd-chrono-map.md
  - ../../../arch-spine-chrono-map/arch-spine-chrono-map.md
  - ../../../../../design/figma/README.md
  - ../../../../../design/figma/tokens/view.css
  - ../../../../../design/mobile/README.md
---

# E01 Map with Events

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Spine impact and deferred](#spine-impact-and-deferred)

## Context and inherited spine

Designs epic E01 of the [PRD](../../../prd-chrono-map/prd-chrono-map.md), which owns the map of events (CAP-1), under the [architecture spine](../../../arch-spine-chrono-map/arch-spine-chrono-map.md). Decisions AD-1 to AD-6, AD-8, AD-10, AD-12 and AD-14 bind this epic. The PRD defines no OKRs yet.

Done when a published event from JSON shows on the deployed map and opens its article.

## Codebase grounding

There is no application code. E01 creates the `app`, `shared`, `build` and `content` folders. Colours, sizes and icons come from `design/`.

A throwaway prototype on 2026-12-29 (maplibre-gl 6.23.1, OpenFreeMap tiles) confirmed the base map in Ukrainian, English and Polish and at phone width. It showed that:

- The tiles have border lines but no country or oblast areas, and their oblast lines do not say which country they belong to.
- geoBoundaries publishes Ukraine's 27 first-level units, including the Autonomous Republic of Crimea and Sevastopol, from OpenStreetMap data under the ODbL licence. The simplified file is about 107 KB compressed.
- Those shapes extend over territorial waters, so their lines run across the sea unless the shapes are cut at the coast.
- MapLibre cannot blur an area. Twelve nested copies of the area, each nearly transparent, give a soft edge that looks right at all five levels; the widest edge shows faint bands, which more copies smooth out.
- maplibre-gl 6 ships only as an ES module with a separate worker file.

## Story seam contracts

### Event file

Values below are fake test content. The example shows one language where the file has three.

```json
{
  "id": "test-event",
  "types": ["social", "economy"],
  "start": { "date": "1600", "approximate": true },
  "end": { "date": "1700-05-01" },
  "title": { "uk": "Тестова подія" },
  "description": { "uk": "Тестовий загальний опис." },
  "shapes": [
    { "from": "1600", "point": [31.6, 49.4] },
    { "from": "1650", "point": [31.6, 49.4], "area": { "type": "Polygon", "coordinates": [] }, "softness": 2 }
  ],
  "entries": [
    { "from": "1650", "to": "1654", "text": { "uk": "Тестовий опис змін." } }
  ],
  "images": [],
  "sources": []
}
```

- `types` holds one or more different types. Their order matters: it decides the event's colour (AD-18).
- An event without `end` continues to the present.
- The first shape starts on the event's start date.
- `softness` is 0 to 4: 0 is a sharp border line, 4 is a very blurred edge. The author sets it for each area.
- `description` and `text` are plain Markdown without HTML.

| Type | Meaning | Colour |
|---|---|---|
| `science`, `culture`, `military`, `social`, `economy`, `people` | The six types in the design | `--color-event-*` in the design |
| `state` | A state, such as the Hetmanate. Always the only type of its event | Teal, `#00d5c8` |
| `context` | Map-only: a neighbouring state. Always the only type of its event | Grey, `#9aa4b2` |

A `context` event has a title, dates and shapes, and no description, entries or images.

### Generated files

| File | Contents | Loaded |
|---|---|---|
| `data/<lang>/eras/<era>.json` | For each event of the era: ID, types, dates, title and shapes | When the era opens |
| `data/<lang>/events/<id>.json` | Description, entries, images and sources | When the visitor opens the event |
| `<lang>/events/<id>/index.html` | Title and description for link previews; starts the app | When the visitor follows a link |

### Shared functions

`shared` exports the event format with its validation, the era list, and functions that parse and compare dates, find the step for a date, decide whether an event overlaps a step, pick the shape and the entries for a step, and pick the colour of an event for the current filters. E02, E03 and E05 use these functions and do not write their own.

## Data schema and migrations

Git holds the event files, so there is no database and no migration at the start. A later change to the format changes all event files in the same pull request.

Validation rejects a file when:

- The ID differs from the file name or is already used.
- `types` is empty, or holds an unknown or repeated type.
- `state` or `context` stands next to another type.
- A `context` event has article content.
- The end is before the start, or a shape or entry lies outside the event's dates.
- A shape has no point, an area is not a valid polygon, or `softness` is not a whole number from 0 to 4.
- A text or caption lacks one of the three languages. Submissions skip this check (AD-11).
- An image lacks an author, a source or a license.

## Component and state flows

```mermaid
sequenceDiagram
  participant V as Visitor
  participant A as App
  participant D as Generated files
  participant T as OpenFreeMap
  V->>A: Opens a link with a date
  par
    A->>T: Load the base map
  and
    A->>D: Load the era
  end
  A->>V: Show events at that date
  V->>A: Picks an event on the map
  A->>D: Load the article
  A->>V: Show the article, put the event in the URL
```

What the visitor sees for a selected date and the step that follows it:

| Part | Rule |
|---|---|
| Events on the map | Every event that overlaps the step. With an event selected, only that event and the neighbouring states that overlap the step |
| Shape of an event, including a neighbouring state | The latest shape that starts before the step ends. It replaces the earlier shape completely |
| Article of the selected event | Every entry that overlaps the step, in date order. With no such entry, the general description |
| Colour of an event | The colour of its first type that the filters do not hide (AD-18) |
| Closing the article | Clears the selection and removes the event from the URL |
| Link to an event without a date | The step that contains the event's start. A date in the link always wins |
| Labels | States and neighbouring states always show their title. Other events show it on hover or when selected |
| Several events under one click | The point nearest the click wins, then the smallest area |

| Failure | What the app does |
|---|---|
| Base map does not load | Shows events and Ukraine's territory on a plain background |
| Era or article does not load | Shows a message with a retry button |
| The link names an unknown event | Shows the map with a message that the event does not exist |

E01 has no controls for the date: it comes from the URL, with a fixed default until E02 and E04.

## Invariants and decisions

### AD-15 — Ukraine's territory comes from our own file

- **Binds:** E01, E05
- **Prevents:** A base map that cannot highlight Ukraine, shows oblast borders of other countries, or takes its border at Crimea from the tiles.
- **Rule:** The repository holds one GeoJSON file with Ukraine's 27 first-level units, based on geoBoundaries data and cut at the coast. The map draws Ukraine's area and every oblast border from this file. From the tiles it takes only the water, undisputed country borders and place names. The map credits geoBoundaries and OpenStreetMap.

### AD-16 — One shared function draws soft edges

- **Binds:** E01, E05
- **Prevents:** The form's preview and the site showing the same area differently.
- **Rule:** The event file stores only the exact area and its softness level from 0 to 4. One function in `shared` turns them into nested transparent areas. The app runs it for the areas on screen and keeps the result. The width of the edge grows with the level and with the size of the area.
- **Why:** A fixed width in kilometres would swallow a small area at level 4.

### AD-17 — States and neighbouring states are event types

- **Binds:** E01, E02, E03, E05
- **Prevents:** Epics recognising states or map-only events in different ways.
- **Rule:** The type `state` marks a state. A state behaves like any other event, including its own filter option. The type `context` marks a map-only event (AD-4). An event with the type `state` or `context` has no other type. No other field changes how an event is listed or shown.
- **Why:** With a second type, a state would stay on the map after the visitor hides states, in the colour of an ordinary event. A battle or a reform of a state is its own event with its own types. Validation can allow combinations later without changing existing files; forbidding them later would mean editing files.

### AD-18 — The first type that the filters show gives the colour

- **Binds:** E01, E02, E03, E05
- **Prevents:** The map, the list and the timeline showing one event in different colours.
- **Rule:** A filter hides an event only when it hides every type of the event. One function in `shared` takes the event's types and the hidden types, and returns the first type that is not hidden. The map, the list, the timeline and the selected date take the event's colour from this function. The function never reorders `types`; the author sets the order.
- **Why:** Until E03 adds filters, no type is hidden, so the first type gives the colour.

## Stack

| Name | Version |
|---|---|
| @turf/buffer (soft edges) | 7.5.1 |

## Spine impact and deferred

- **Spine impact:** no decision changes its meaning. AD-5 now says "types". The spine's contract index can point to this document for the event file, the generated files and the date rules.
- **Deferred to the build of E01:** exact edge widths, line widths and zoom limits; how the territory file is cut at the coast; which cities show at which zoom.
- **First deployment:** the site at `ukr.fyi` shows the fake test events under a visible "test data" notice and asks search engines not to index it. Both go away when real content arrives.
- **Kept as is:** the base map shows modern water, including the 20th-century Dnipro reservoirs, at every date.
