---
id: 3
type: story
title: "Visitors read about an event"
parent: epic-map-with-events
covers: [E01-REQ-19, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-25, E01-REQ-26, E01-REQ-27, E01-REQ-28, E01-REQ-30, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-35, E01-REQ-36, E01-REQ-37, E01-REQ-38, E01-REQ-39, E01-REQ-40, E01-REQ-41, E01-REQ-42, E01-REQ-43, E01-REQ-44, E01-REQ-45, E01-REQ-46]
invariants: [INV-4, INV-5, INV-6]
context: [_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md, design/figma/README.md, design/figma/tokens/view.css, design/icons/README.md, design/mobile/README.md, design/mobile/index.html]
after: [2]
refined: true
hitl: true
risk: medium
---

# Visitors read about an event

## Description

Until now the map only shows where events are. After this story a visitor can pick an event and read about it. Every event also gets its own address, which opens the map with that article.

**What the visitor gets**

- An article on the right of a wide screen, or in a panel at the bottom of a phone. Its text follows the date in the link.
- A map that shows only the picked event and the neighbouring states while the article is open.
- Several ways to close the article, each of which brings the other events back.
- A link to an event that works in another browser.

**What the project gets**

- An article file and a page for every event in each language.
- Images served from their own storage, outside the repository.

**What the maintainer does by hand**

- Creates the image storage in Cloudflare R2 and puts one test image in it. This is done; Notes give the address.

## Requirements

Picking an event

- **E01-REQ-19 — Open an event:** WHEN a visitor clicks the point or the area of an event, the app shall open the event's article.
- **E01-REQ-20 — Event in the URL:** WHEN a visitor picks an event, the app shall put the event in the URL.
- **E01-REQ-21 — Nearest point:** WHEN several event points lie under one click, the app shall pick the nearest point.
- **E01-REQ-21 — Point before area:** WHEN a point and an area lie under one click, the app shall pick the point.
- **E01-REQ-21 — Smallest area:** WHEN only areas lie under one click, the app shall pick the smallest area.
- **E01-REQ-22 — Map-only events:** IF a click picks a map-only event, THEN the app shall leave the selection unchanged.
- **E01-REQ-41 — Empty map click:** IF a visitor clicks an empty part of the map, THEN the app shall leave the selection unchanged.
- **E01-REQ-43 — Event outside the date:** WHEN a visitor picks an event that does not exist at the selected date, the app shall move the selected date to the step that contains the event's start.

The map while an event is selected

- **E01-REQ-33 — Others hidden:** WHILE an event is selected, the map shall hide every other event except the neighbouring states that overlap the step.
- **E01-REQ-32 — Name:** WHILE an event is selected, the map shall show its name.
- **E01-REQ-34 — Unselect button:** WHILE an event is selected, the map shall show an "Unselect" button near the bottom of its visible part.

The article

- **E01-REQ-23 — Header:** The article's header shall show the event's title and the selected date.
- **E01-REQ-23 — Entries:** The article shall show, in date order, every entry that overlaps the step.
- **E01-REQ-23 — Text format:** The article shall show Markdown in its texts as formatted text.
- **E01-REQ-23 — No HTML:** IF a text contains HTML, THEN the article shall not run it.
- **E01-REQ-24 — General description:** IF no entry overlaps the step, THEN the article shall show the event's general description.
- **E01-REQ-25 — Images:** The article shall show each image with its caption, author, source and license.
- **E01-REQ-40 — Fixed header:** WHILE the article's text scrolls, its header shall stay visible.
- **E01-REQ-27 — Article failure:** IF an article does not load, THEN the app shall show a message with a retry button.
- **E01-REQ-27 — Retry:** WHEN a visitor presses the retry button, the app shall request the article again.

The event's own address

- **E01-REQ-26 — Event page:** WHEN a visitor opens an event's own address, the app shall show the map with that event's article open.
- **E01-REQ-26 — Language:** The event's own address shall open the article in the language of the address.
- **E01-REQ-26 — Page contents:** The HTML of an event's page shall contain the event's title and description for link previews.
- **E01-REQ-42 — Link without a date:** IF a link names an event and no date, THEN the app shall select the step that contains the event's start.
- **E01-REQ-28 — Unknown event:** IF a link names an unknown event, THEN the app shall show the map with a message that the event does not exist.

Closing

- **E01-REQ-35 — Unselect:** WHEN a visitor presses "Unselect", the app shall clear the selection.
- **E01-REQ-35 — Second click:** WHEN a visitor clicks the selected event on the map again, the app shall clear the selection.
- **E01-REQ-36 — Close the article:** WHEN a visitor presses the ✕ button in the article's header or the `Esc` key, the app shall close the article.
- **E01-REQ-37 — Closing clears:** WHEN the article closes, the app shall clear the selection.
- **E01-REQ-38 — Clearing closes:** WHEN the selection clears, the app shall close the article.
- **E01-REQ-39 — Event leaves the URL:** WHEN the selection clears, the app shall remove the event from the URL.
- **E01-REQ-39 — Date stays:** WHEN the selection clears, the app shall keep the selected date.

Phone

- **E01-REQ-30 — Panel:** WHILE the screen is phone width, the article shall open as a panel at the bottom.
- **E01-REQ-30 — Collapsed:** WHEN an article opens on a phone, the panel shall show only the title, the date and the first lines.
- **E01-REQ-44 — Expand and collapse:** WHEN a visitor on a phone presses the ⌃ / ⌄ button or taps the article's header, the app shall expand or collapse the article.
- **E01-REQ-45 — No swipes:** The article panel shall not react to swipe gestures.
- **E01-REQ-46 — Back button:** WHEN a visitor on a phone presses the browser's Back button after picking an event, the app shall close the article.

## Invariants & Boundaries

- Binding invariants: `INV-4` (Addressable view), `INV-5` (Translatable interface), `INV-6` (Translated before publishing)
- Must not change: which events a date shows with nothing selected, the shape of an event at a date, the colours and edges of areas, names on hover, Crimea and Perekop, the credits, the test notice, `noindex` on every page.
- Later in this epic: type icons and merging (story 4), the list of events in one place (story 5). Until then two events at exactly the same point cannot both be opened from the map; their addresses work.
- Other epics: controls that change the date and their place below the phone article (E02), the event list and filters (E03), the preview image and invalid links other than an unknown event (E04), uploading images (E05).
- Test content is clearly fake in all three languages. The test image shows no real person, place or historical object.

## Verification

Dates are in the Early Modern era, where a step is 10 years. The test events need: an event with one entry in 1650-1659, two entries that overlap 1660-1669, and none later; an event that starts in 1648; an event with an image; an event with a long text; a small area inside a larger one; a point inside another event's area.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-19, 20 | Click a point; click an area away from its point | The article of that event opens; the address becomes `/uk/events/<id>/?date=1650` | Browser test |
| E01-REQ-21 | Click between two close points; a point inside an area; a small area inside a larger one | The nearest point; the point; the small area | Browser test |
| E01-REQ-22, 41 | Click a neighbouring state, then the empty map, with and without a selection | The article and the address do not change | Browser test |
| E01-REQ-32, 33 | Select an event next to other events and a neighbouring state | Only the event with its name and the neighbouring state remain | Browser test |
| E01-REQ-23, 24 | One event at 1650, 1660 and 1670 | One entry; two entries in date order; the general description | Browser test, unit test of the shared function |
| E01-REQ-23 | A text with bold, a link and a `<script>` tag | Bold and a link show; the script does not run | Automated test |
| E01-REQ-25 | Open the event with an image | The image from the storage address with caption, author, source and license | Browser test, live site |
| E01-REQ-27 | Block the article file, then unblock it and press retry | A message with a button; the article | Browser test |
| E01-REQ-26 | Open an event's address in a new browser, in `uk`, `en`, `pl` | The map with the article in that language; the page's HTML has the title and description | Browser test in each language |
| E01-REQ-42 | Link to the event from 1648 without a date | The date in the address is 1640, and the event shows | Browser test |
| E01-REQ-28 | Open `/uk/events/no-such-event/` | The map with its events and the message | Browser test, live site |
| E01-REQ-43 | Pick an event from 1648 while the date is 1700 | The date becomes 1640 | Automated test; the map cannot reach this case |
| E01-REQ-34 to 39 | Close with ✕, `Esc`, "Unselect" and a click on the selected event | Each time the article closes, the other events return, the event leaves the address and the date stays | Browser test at 1440 px; all but `Esc` also at 360 px |
| E01-REQ-40 | Scroll a long article at 1440 and 360 px | The header with ✕ stays in place | Browser test |
| E01-REQ-30, 44 | At 360 px pick an event; press ⌃, then ⌄; tap the header twice | Collapsed; expanded, collapsed; expanded, collapsed | Browser test |
| E01-REQ-45 | Swipe up and down on the collapsed and the expanded panel | The panel does not open, close or change its height | Browser test with touch |
| E01-REQ-46 | At 360 px pick an event, press Back | The article closes and the site stays open | Browser test |
| INV-5 | Buttons and messages of this story in `uk`, `en`, `pl` | Texts in the language of the address | Browser test in each language |

Verify: On `https://ukr.fyi`, clicking a test event opens its article and changes the address; that address opens the same article in another browser, and another date shows different text. Each way of closing brings the other events back, also at phone width.

## References

- parent — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/epic-map-with-events.md, sections Requirements, Notes
- architecture — _bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md, sections Story seam contracts, Component and state flows (AD-17, AD-18)
- architecture — _bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md (AD-4, AD-6, AD-8, AD-12, AD-14)
- prd — _bmad-output/initiative-chrono-map/prd-chrono-map/prd-chrono-map.md, section E01: Map with events
- design — design/figma/README.md (`view@2x.png` shows the article on a wide screen)
- design — design/mobile/README.md (`index.html#article` and `#article-open` show the phone panel)

## Notes

The maintainer's part is done (2026-12-31): the image storage is public at `https://images.ukr.fyi/` and holds one test image. No R2 key is needed in the repository.

| Test image | Value |
| --- | --- |
| Address | `https://images.ukr.fyi/test-2.webp` (1200×800, WebP) |
| Author | ukrfyi (тест) |
| Source | створено для перевірки сайту |
| License | CC0 1.0 |

- An event's address names no era, and its date can lie in an era where the event does not exist. The generated article file, as the epic design lists it, has no title, types or dates, so the app could not find the event's step or tell an unknown event from one in another era. The builder adds what is missing and updates the epic design together with the code.
- GitHub Pages has no page for an unknown event, so its address needs a fallback page that starts the app.
- A date in a link always wins (epic design). If the event does not exist at that date, the article shows the general description and the map does not show the event.
- On a phone an expanded article leaves no visible map, so "Unselect" shows only while the article is collapsed, as in the mobile prototype.
- Decision: 2026-12-31 — the article ends with the event's list of sources, as in the mobile prototype. The epic does not require it.
- Decision: 2026-12-31 — when an article shows entries, each entry has its own dates above the text.
- Decision: 2026-12-31 — images show below the text at every date, because they belong to the event and not to an entry.
- Decision: 2026-12-31 — the map moves only when the selected event's point is outside the visible part of the map or under the article; then it moves just enough to show the point, without zooming.
- Decision: 2026-12-31 — Back closes the article on a wide screen too, not only on a phone.
- Decision: 2026-12-31 — after a visitor closes the article in another way, Back does not open it again.
- Decision: 2026-12-31 — a link to a map-only event shows the same message as an unknown event.
- Decision: 2026-12-31 — the maintainer approved this ticket.
