---
title: "Visitors open events that share one place"
ticket: 5
status: done
interactive: true
review: "medium"
baseline_revision: "8c29f0b79295138396151e52cfafc207e44571db"
---

# Visitors open events that share one place: result

The story works locally, and the maintainer approved it on 2026-12-31, before the merge. The check on `https://ukr.fyi` is `NOT VERIFIED`: it needs the merge. No real phone was used.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 40 files, `npm run typecheck` and `npm run build` pass, `npm test`: 205 passed, `npm run test:browser`: 92 passed against the built site with the real base map. In the table, "list" is `tests/browser/list.spec.ts`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E01-REQ-50 | `app/list/hover-list.ts:5` | list:76, list:291 | The list shows over the icon and over itself, and hides 0.3 s after the mouse leaves |
| E01-REQ-51 | `app/map/EventMap.tsx:64` | list:93 | The list stays, with ✕; the zoom and the address do not change |
| E01-REQ-52 | `app/map/EventMap.tsx:64` | list:332 | A tap opens the kept list |
| E01-REQ-53 | `app/styles.css:448` | list:332, list:388 | A panel at the bottom at 360 px; the article is hidden and comes back |
| E01-REQ-54 | `app/map/EventMap.tsx:54`, `app/map/EventMap.tsx:162` | list:111, list:158 | ✕, `Esc`, the empty map, the article and the icon close it; it does not open again until the mouse leaves the icon |
| E01-REQ-55 | `app/map/EventMap.tsx:149` | list:138 | One press, also held down, closes only the list; the next closes the article |
| E01-REQ-56 | `app/view.ts:134` | list:332, list:354, list:369 | Back closes the list, and from a picked article returns to the map; no extra entry stays |
| E01-REQ-57 | `app/map/EventMap.tsx:134` | list:167 | Zooming in and other events on the map close it |
| E01-REQ-58 | `app/view.ts:108` | list:186 | Both events with the same point open their own article |
| E01-REQ-59 | `app/list/EventList.tsx:66` | list:201 | Type icons, name and dates, in the order of the icon |
| E01-REQ-60 | `app/list/EventList.tsx:51` | list:201, list:138 | Grey rows without a button; a click changes nothing |
| E01-REQ-63 | `app/map/merge-events.ts:311`, `app/map/icon-images.ts:122` | list:226, list:479, unit `merge-events.test.ts` | "Show 2 more" under an icon of five opens all five, by mouse and by touch |
| INV-5 | `app/locales/` | list:516, unit `app.test.ts` | Headings for 2, 5 and 6 events and "show N more" in `uk`, `en`, `pl`; every plural form exists |

## Rulings

- The list stands beside its icon, not in the corner as in the sketch - the mouse has to reach it from the icon - a change in `app/list/ListPopup.tsx`.
- An approximate date shows as "бл. 1733", "c. 1733", "ok. 1733", and an event without an end as "1732 – дотепер", "present", "obecnie" - no document says how, and an approximate date must not look exact - texts in `app/locales/`.
- The heading says "in one place" only for events within 10 km of each other; otherwise it is only the number - the full list can hold events that are far apart - none.
- With the list of far events open, a click on their icon closes the list and zooms in - both rules of the ticket hold - none.
- A click outside the list also does what it does without a list, such as opening another event - a second click would be a surprise - none.
- "Show N more" always shows, and names of ordinary events give way to it; it never makes events merge - at rare places it can cover the name of a state.
- Turning a phone so that the width passes 768 px closes the list - the list has another place there - the visitor opens it again.

## Changed tests

`tests/unit/app.test.ts` compared the keys of the languages one to one. Languages have different plural forms, so it now compares them without the form, and a new test asks for every form.

## Review

Medium: one independent reviewer, two passes. Verdict: one medium and three low findings. Coverage: every assigned file, before the fixes below.

- Fixed (medium): on a window 768 to about 945 px wide with an article open, the list left the screen on the left.
- Fixed (low): after Back closed a list under the mouse, the next list did not hide.
- Fixed (low): turning a small phone put the credits behind the list or far above it.
- Fixed (low): zooming in from the full list on a phone ignored the article that came back.
- Rejected: none.

Each fix has a browser test that failed before.

## Left for the maintainer

1. Look at the list on `/uk/?date=1730` and at "show N more" on `/uk/?date=1720`, also at phone width.
2. After the merge, do the same on `https://ukr.fyi`, and on a real phone close the list with Back.
