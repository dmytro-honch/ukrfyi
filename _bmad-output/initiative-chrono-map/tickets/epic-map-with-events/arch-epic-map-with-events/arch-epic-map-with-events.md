---
title: "E01 Map with Events"
template: arch-epic
label: "Epic Technical Design"
version: 1.4.0
status: final
created: "2026-12-29"
updated: "2026-12-31"
sources:
  - ../epic-map-with-events.md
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

The first story built the `app`, `shared`, `build` and `content` folders: test events show as points from one map source, in the colour that `shared/event-types.ts` picks. The map zooms from 3 to 10. Since the second story, events also show areas, and `shared/soft-edge.ts` draws their edges. Colours, sizes and icons come from `design/`.

A throwaway prototype on 2026-12-29 (maplibre-gl 6.23.1, OpenFreeMap tiles) confirmed the base map in Ukrainian, English and Polish and at phone width. It showed that:

- The tiles have border lines but no country or oblast areas, and their oblast lines do not say which country they belong to.
- geoBoundaries publishes Ukraine's 27 first-level units, including the Autonomous Republic of Crimea and Sevastopol, from OpenStreetMap data under the ODbL licence. The simplified file is about 107 KB compressed.
- Those shapes extend over territorial waters, so their lines run across the sea unless the shapes are cut at the coast.
- MapLibre cannot blur an area. Twelve nested copies of the area, each nearly transparent, give a soft edge that looks right at all five levels; the widest edge shows faint bands, which more copies smooth out.
- maplibre-gl 6 ships only as an ES module with a separate worker file.

A second throwaway prototype on 2026-12-30 measured the merging of events by the size of their names (E01-REQ-64). It ran in desktop Chrome with made-up events, real text widths in Inter and 32px icons. Each time covers every zoom level at once; the phone figure is the same run with the processor slowed six times, not a real phone.

| Events on the map, of them states | Desktop | Slowed six times |
|---|---|---|
| 50, 8 | 1 ms | 2 ms |
| 200, 12 | 2 ms | 8 ms |
| 1000, 20 | 7 ms | 42 ms |

The cost in time is small. The risk is a chain reaction: when the names of ordinary events under a merged icon also force merging, each merge adds names that cause the next one. With 200 events and the whole country in view (zoom 4.5):

| Names that force merging | Icons left | Largest icon holds |
|---|---|---|
| None, only overlapping points | 30 | 28 events |
| States and neighbouring states | 28 | 36 events |
| All names under merged icons too | 20 | 84 events |

MapLibre's own clustering does not fit: it knows only the distance between points. Its label placement hides a name that does not fit, and does not merge events.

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
  "areaColor": "sand",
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

- `types` holds one or more different types. Their order matters: it decides the colour of the event's point (AD-18).
- An event without `end` continues to the present.
- The first shape starts on the event's start date.
- `area` is a GeoJSON `Polygon`, or a `MultiPolygon` for several separate territories at the same date. They share the point and the softness of the shape, and must not touch or overlap. One can lie in a hole of another.
- `softness` is 0 to 4: 0 is a sharp border line, 4 is a very blurred edge. The author sets it for each area.
- `areaColor` is the name of a colour in the palette below. It belongs to the event, not to a shape, so a state keeps its colour when its borders change. An event with an area in any shape must have it; an event without areas must not. Neighbouring states follow the same rule.
- `description` and `text` are plain Markdown without HTML.

| Type | Meaning | Colour of the point |
|---|---|---|
| `science`, `culture`, `military`, `social`, `economy`, `people` | The six types in the design | `--color-event-*` in the design |
| `state` | A state, such as the Hetmanate. Always the only type of its event | Teal, `#00d5c8` |
| `context` | Map-only: a neighbouring state. Always the only type of its event | Grey, `#9aa4b2` |

A `context` event has a title, dates, shapes and an area colour if it has an area, and no description, entries or images.

Palette for areas:

| Name | Starting value |
|---|---|
| `maroon` | `#7b252b` |
| `sand` | `#c0af4d` |
| `mint` | `#bcebd1` |
| `blue` | `#7fa3c2` |
| `violet` | `#5d57a4` |
| `brown` | `#a0600b` |

`shared` holds the palette. Files store only the name, so a value can change without editing content. The values were picked by calculation to stay apart from each other and from the map of Ukraine when half transparent, also with red-green colour blindness. Nobody has judged them on the screen yet. More colours can be added, but eight softer ones were too close to tell apart. Two neighbouring areas can still get the same colour; the author avoids that.

### Generated files

| File | Contents | Loaded |
|---|---|---|
| `data/<lang>/eras/<era>.json` | For each event of the era: ID, types, dates, title, area colour and shapes | When the era opens |
| `data/<lang>/events/<id>.json` | Title, types, start, end, description, entries, images and sources | When the visitor opens the event |
| `<lang>/events/<id>/index.html` | Title and description for link previews; starts the app | When the visitor follows a link |
| `404.html` | The app without an event | At every address without a file, such as that of an unknown event |

- The article file repeats the title, the types, the start and the end, because a link names no era: without a date the app takes the event's step from this file, and with a date it checks here whether the event exists at it. The date buttons stay within the same dates. The types give the colour of the selected date and of the span on the timeline.
- A map-only event has no article file and no page. Its address therefore opens like that of an unknown event.
- The app knows an unknown event by the 404 answer to its article file. Any other failure shows the retry button.

### Shared functions

`shared` exports the event format with its validation, the era list, and functions that parse and compare dates, find the step for a date, format dates for people, decide whether an event overlaps a step, pick the shape and the entries for a step, and pick the type that colours an event for the current filters. It also exports the colours of the types and the palette for areas. E02, E03 and E05 use these functions and do not write their own.

## Data schema and migrations

Git holds the event files, so there is no database and no migration at the start. A later change to the format changes all event files in the same pull request.

Validation rejects a file when:

- The ID differs from the file name or is already used.
- `types` is empty, or holds an unknown or repeated type.
- `state` or `context` stands next to another type.
- A `context` event has article content.
- The end is before the start, or a shape or entry lies outside the event's dates.
- A shape has no point, a territory of an area is not a valid polygon, territories touch or overlap, or `softness` is not a whole number from 0 to 4.
- `areaColor` is not in the palette, is missing from an event with an area, or stands in an event without areas.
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
| Colour and icon of a point | Those of the event's first type that the filters do not hide (AD-18). A neighbouring state has no icon |
| Colour of an area | The event's `areaColor`, whatever the filters hide (AD-18) |
| Overlapping events | One merged icon with their number (AD-19). Areas never merge |
| Closing the article | Clears the selection and removes the event from the URL |
| Link to an event without a date | The step that contains the event's start |
| Link to an event with a date | The date wins. If the event does not exist at it, the map shows that date with a message and no article (E02) |
| Link with a date between two steps | The earlier step (E02) |
| Labels | States and neighbouring states always show their title, unless they are merged. Other events show it on hover, when selected, or under a merged icon where there is room (AD-19) |
| List of a merged icon | Opens for events within 10 km of each other, or with "show N more". Beside the icon on a wide screen, at the bottom in the place of the article on a phone |
| Several events under one click | The point nearest the click wins, then the smallest area |

| Failure | What the app does |
|---|---|
| Base map does not load | Shows events and Ukraine's territory on a plain background |
| Era or article does not load | Shows a message with a retry button |
| The link names an unknown event | Shows the map with a message that the event does not exist |

The app gives the map new events only after the map has drawn the earlier ones. MapLibre can otherwise finish an earlier tile last and leave old events on the screen.

`app/view.ts` holds the list that a visitor keeps open, but the address does not name it. At phone width the open list has its own entry in the browser's history, so that Back closes it. An article picked from the list replaces that entry. The list that only the mouse holds open is not part of the view.

E01 has no controls for the date: it comes from the URL, with a fixed default until E02 and E04.

## Invariants and decisions

### AD-15 — Ukraine's territory comes from our own file

- **Binds:** E01, E05
- **Prevents:** A base map that cannot highlight Ukraine, shows oblast borders of other countries, or takes its border at Crimea from the tiles.
- **Rule:** The repository holds one GeoJSON file with Ukraine's 27 first-level units, based on geoBoundaries data and cut at the coast. The map draws Ukraine's area and every oblast border from this file. From the tiles it takes only the water, undisputed country borders and place names. The map credits geoBoundaries and OpenStreetMap.

### AD-16 — One shared function draws soft edges

- **Binds:** E01, E05
- **Prevents:** The form's preview and the site showing the same area differently.
- **Rule:** The event file stores only the exact area and its softness level from 0 to 4. One function in `shared` turns them into nested transparent rings that do not overlap. The app runs it for the areas on screen and keeps the result. The width of the edge grows with the level and with the size of the area.
- **Why:** A fixed width in kilometres would swallow a small area at level 4. Copies that overlap change the colour: the browser rounds it at every copy.

### AD-17 — States and neighbouring states are event types

- **Binds:** E01, E02, E03, E05
- **Prevents:** Epics recognising states or map-only events in different ways.
- **Rule:** The type `state` marks a state. A state behaves like any other event, including its own filter option. The type `context` marks a map-only event (AD-4). An event with the type `state` or `context` has no other type. No other field changes how an event is listed or shown, except `areaColor`, which colours only its area (AD-18).
- **Why:** With a second type, a state would stay on the map after the visitor hides states, in the colour of an ordinary event. A battle or a reform of a state is its own event with its own types. Validation can allow combinations later without changing existing files; forbidding them later would mean editing files.

### AD-18 — The type colours the point, the author colours the area

- **Binds:** E01, E02, E03, E05
- **Prevents:** The map, the list and the timeline showing one event in different colours, and an area whose colour looks like an event type.
- **Rule:**
  - A filter hides an event only when it hides every type of the event. One function in `shared` takes the event's types and the hidden types, and returns the first type that is not hidden. The function never reorders `types`; the author sets the order.
  - That type gives the colour and the icon of the event's point. The list, the timeline and the selected date use the same colour.
  - The area takes its colour only from `areaColor`. Filters do not change it. Nothing outside the map uses it, except the form.
  - A merged icon has no colour of its own. It shows the type that this function returns for each of its events, in the order of the events and without repeats, up to the limit of E01-REQ-61.
- **Why:** The colour of a point answers "what kind of event", the colour of an area answers "which event or state". Several states on one map would otherwise all be teal. Until E03 adds filters, no type is hidden, so the first type gives the colour.
- **Note:** In the sketch of merged icons the middle capsule skips a type. This rule wins over the sketch.

### AD-19 — Our own function merges events, once for all zoom levels

- **Binds:** E01, E03, E05
- **Prevents:** Icons that merge again while the visitor zooms in, names that flicker, and a chain of names that swallows half the map.
- **Rule:**
  - One function takes the events on the map after the date and the filters, and returns the groups for every quarter of a zoom level, from the closest zoom to the farthest. Each level starts from the groups of the closer one, so zooming in only separates events. The app shows the level at or just below the current zoom.
  - It runs again only when the events, the filters, the selection, the language or the phone layout change, not when the map moves or zooms.
  - Two things merge events: overlapping icons, and overlapping names of states or neighbouring states, alone or under a merged icon. A name of a single event first tries below, above, right and left of its point. Under a merged icon names stand only below.
  - The names of ordinary events under a merged icon never cause merging. The map leaves out those that would cover another name.
  - "Show N more" never causes merging either. It always shows, and the names of ordinary events give way to it.
  - A merged icon stands at the average position of its events' points.
  - The selected event does not take part in merging. Its name takes its place first; a neighbouring state's name that then has no free side is hidden.
  - Names are measured in the font that draws them, after it has loaded, and that font comes from our site. Otherwise the measured size is wrong, and names disappear with the base map.
  - A click that zooms in goes to the zoom that fits the icon's events, or closer, to the first level where they separate.
- **Why:** The merging costs a few milliseconds (see Codebase grounding). In 160 runs with up to 1000 made-up events, every icon left at zoom 10 held only events within 10 km of each other, so a click always separates events that are farther apart.

## Stack

| Name | Version |
|---|---|
| @turf/buffer, @turf/simplify, @turf/area (soft edges) | 7.5.1 |

## Spine impact and deferred

- **Epic impact:** the epic follows AD-18 and AD-19 since 2026-12-30: E01-REQ-62 and E01-REQ-64 are reworded, E01-REQ-67 to E01-REQ-69 are new.
- **Spine impact:** no decision changes its meaning. AD-5 now says "types". The spine's contract index can point to this document for the event file, the generated files and the date rules.
- **Deferred to the build of E01:** exact edge widths, line widths and zoom limits; how the territory file is cut at the coast; which cities show at which zoom; the transparency of areas.
- **Settled in the build of story 4:** MapLibre layers draw the points, the merged icons and the names. An icon is 32px high, a neighbouring state's dot 16px, a name 14px. `app/map/merge-events.ts` holds the sizes that decide what overlaps, and the drawing uses the same values.
- **Settled in the build of story 5:** the list waits 0.3 seconds for the mouse to come from the icon. An approximate date shows as "c. 1733", an event without an end as "1732 – present".
- **First deployment:** the site at `ukr.fyi` shows the fake test events under a visible "test data" notice and asks search engines not to index it. Both go away when real content arrives.
- **Kept as is:** the base map shows modern water, including the 20th-century Dnipro reservoirs, at every date.
