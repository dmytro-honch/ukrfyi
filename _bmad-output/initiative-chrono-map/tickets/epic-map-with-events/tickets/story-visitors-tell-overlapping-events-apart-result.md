---
title: "Visitors tell overlapping events apart"
ticket: 4
status: done
interactive: true
review: "medium"
baseline_revision: "0220c41d0caa2fc33bc551bbc8b6f3e6715568b6"
---

# Visitors tell overlapping events apart: result

The story works locally, and the maintainer approved it on 2026-12-31, before the merge. The check on `https://ukr.fyi` is `NOT VERIFIED`: it needs the merge.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 34 files, `npm run typecheck` and `npm run build` pass, `npm test`: 201 passed, `npm run test:browser`: 65 passed against the built site with the real base map. In the table, "browser" is `tests/browser/merging.spec.ts` and "unit" is `tests/unit/merge-events.test.ts`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E01-REQ-65 | `app/map/icon-images.ts:55` | browser:43 | Seven types with their own icon and colour; a neighbouring state is a plain grey dot |
| E01-REQ-66 | `app/map/events-on-map.ts:64` | browser:132 | The area is highlighted over its point, and not after |
| E01-REQ-47 | `app/map/merge-events.ts:163` | browser:75, browser:90, unit:43 | One icon with the right number; the areas of its events stay |
| E01-REQ-64 | `app/map/merge-events.ts:234` | unit:97, browser:110 | States with long names share an icon with their points apart; short names move instead. Names of ordinary events never merge them |
| E01-REQ-48 | `app/map/merge-events.ts:319` | browser:75, unit:68 | Zoom 3 to 10 and back: one icon, two points, one icon. With 200 made-up events no group joins again closer in |
| E01-REQ-69 | `app/map/merge-events.ts:79` | browser:150, browser:167, unit:164 | The point stays separate and clickable; a neighbour's name moves or disappears, and returns |
| E01-REQ-61 | `app/map/icon-images.ts:74` | browser:90, browser:214 | Three types at 1440 px, two at 360 px, a grey dot for the neighbouring state, then the number |
| E01-REQ-62 | `app/map/merge-events.ts:250` | browser:90, unit:137 | State, neighbouring state, then the event that starts first |
| E01-REQ-68 | `app/map/merge-events.ts:250` | unit:155 | The name of the state shows, the ordinary names do not |
| E01-REQ-49 | `app/map/events-on-map.ts:114` | browser:121, browser:214, unit:198 | The map zooms in until the events stand apart; no article opens and the address stays |
| INV-5 | `app/locales/` | unit `app.test.ts` | The story adds no interface text; names follow the language |

Merging 1000 made-up events for all zoom levels takes 30 to 40 ms on the development computer. No phone was measured.

## Rulings

- Two states alone never merge because of their names - one of them can always move - the ticket's case needs a third event nearby, so the test has one.
- A name first looks for a side without another icon, then takes a side that only an icon stands on - names stay readable - none; only names make events merge.
- All names are 14 px at every zoom; the names of states were 13 to 18 px - the merging needs one size - a constant in `app/map/measure-names.ts`.
- Labels of the base map no longer fade in - fading names would lag behind the icons - one option in `app/map/EventMap.tsx`.
- The highlight shows the exact border of an area, also when its edge is soft - a soft edge has no line to highlight - the border looks sharper than the author chose.
- When the point of a selected event and a neighbouring state's dot overlap, a click goes to the event - it has to stay clickable - none.
- The finger reach is 6 px, not 16 - icons are now 32 px wide - none.
- The mouse still shows the name of an ordinary event over its area when the event is merged - the name under the icon can be far away - the name can show twice.
- The events show after 3 seconds even without the font of the names, and are measured again when it arrives - a slow font must not hide the events - they can regroup once.

## Changed tests

Points are now merged when zoomed out, so five older browser tests zoom in first, hide the icons or look at merged events too. The two cases that clicked between overlapping points are now one tap between two close points, because overlapping points no longer exist.

## Review

Medium: one independent reviewer, two passes. Verdict: one medium and one low finding. Coverage: every assigned file, before the fixes below.

- Fixed (medium): the map found icons by a square larger than their picture, so a click near the edge of a point or a merged icon could go to its neighbour.
- Fixed (low): names measured before their font arrived kept wrong sizes.
- Rejected: none.

Both fixes have a browser test that failed before.

## Left for the maintainer

1. Look at the icons, the names and the highlight on `/uk/?date=1650` and `/uk/?date=1720`.
2. After the merge, open `https://ukr.fyi/uk/?date=1720`, zoom out and in, and click a merged icon.
