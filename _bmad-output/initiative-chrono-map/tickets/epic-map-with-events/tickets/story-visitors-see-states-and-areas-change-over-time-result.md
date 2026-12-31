---
title: "Visitors see states and areas change over time"
ticket: 2
status: built
interactive: true
review: "medium"
baseline_revision: "dd7cc93a41fb965708f1c16ee22b67661c4974db"
---

# Visitors see states and areas change over time: result

The story works locally. The check on `https://ukr.fyi` is `NOT VERIFIED`: it needs the merge.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 20 files, `npm run typecheck` and `npm run build` pass, `npm test`: 140 passed, `npm run test:browser`: 21 passed against the built site with the real base map. In the table, "browser" is `tests/browser/map.spec.ts` and "unit" is `tests/unit/`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E01-REQ-14 | `shared/events-at.ts:9`, `app/map/event-features.ts:40` | browser:195, unit `events-at.test.ts` | The state and the neighbouring state show one area each, different in 1650 and 1700. The three cases of the ticket give the expected shape |
| E01-REQ-15 | `shared/soft-edge.ts:35`, `app/map/style.ts:113`, `:124` | unit `soft-edge.test.ts`, browser:132, screenshots of the whole country and at zoom 7 | A border line only at 0; the fade is wider at each level and for a larger area. The five edges look different. At zoom 7 very faint steps can be found in the widest fades |
| E01-REQ-16 | `app/map/style.ts:179`, `app/map/names-font.ts` | browser:216 at zoom 3 to 10 next to Dnipro, browser:351 in `uk`, `en`, `pl`, browser:376 | The names always show, also without the base map, in Inter from our site |
| E01-REQ-17 | `app/map/hover-name.ts:7` | browser:229 | The name shows over a point and an area and hides after; the nearest point wins, then the smallest area. A tap on an emulated phone shows no name |
| E01-REQ-31 | `shared/event.ts:62`, `:79`, `app/map/style.ts:113` | browser:132, browser:187, browser:376, unit `content.test.ts` | Areas lie under the points, separate territories all show, areas stay without the base map; a broken territory is rejected |
| E01-REQ-67 | `shared/areas.ts:7`, `shared/event.ts:154` | browser:132, browser:148, browser:195, unit `content.test.ts` | Areas have their palette colour, drawn evenly, and keep it at both dates; a missing, unknown or needless colour is rejected |
| INV-6 | `shared/event.ts` | unit `content.test.ts`, browser:351 | The rule for translations is unchanged; names follow the language |

## Rulings

- Territories of one area must not touch or overlap; one can lie in a hole of another - overlaps would be darker - an author who draws two touching territories must join them.
- Each separate territory gets a fade of its own size - a small exclave would disappear in the fade of a large state - its edge looks sharper than that of the main territory.
- The soft edge is drawn as rings that do not overlap, not as copies on top of each other - 40 copies changed the colour by rounding - an area only a few pixels wide can still have a slightly wrong opacity in places.
- The outline is simplified by 3% of the width of the fade before it is blurred - an outline of 700 to 900 points took 1 to 5 seconds, now about 50 ms - none visible; softness 0 keeps the exact outline.
- The name on hover follows the mouse and includes the blurred edge - it stays readable in a large area whose point is off the screen - story 4 can move it.
- The fade is centred on the exact edge; areas have 55% opacity - the exact edge is where the colour is half faded - both are constants in `shared/soft-edge.ts`.

## Review

Medium: one independent reviewer, two passes. Verdict: one low finding, no blockers. Coverage: every assigned file, before the fixes below.

- Fixed: when a fade closed a C-shaped hole, the island inside it was drawn twice. The test fails on the old code.
- Fixed, found in a screenshot after the review started: at a far zoom parts of an area had a wrong opacity, because the map simplified the thin rings until they crossed. A browser test compares the drawn colour and fails without the fix.
- Rejected: none.

## Left for the maintainer

1. Look at the colours of the palette, the five edges and the names on the screen.
2. After the merge, open `https://ukr.fyi/uk/?date=1650` and `?date=1700` and compare the territories.
