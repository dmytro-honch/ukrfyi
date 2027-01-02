---
title: "Visitors see where they are in time"
ticket: 2
status: built
interactive: true
review: "medium"
baseline_revision: "be5d20c9cbc74f9a2b7561f76b6e49decc264445"
---

# Visitors see where they are in time: result

The story works locally. The check on `https://ukr.fyi` is `NOT VERIFIED`: it needs the merge. No real phone and no Safari was used.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 54 files, `npm run typecheck` and `npm run build` pass, `npm test`: 252 passed. Browser tests: 151 passed without a retry, against the built site with the real base map. They ran as four parallel shards against one preview server, with the settings of `playwright.config.ts`. In the table, "timeline" is `tests/browser/timeline.spec.ts` and "scale" is `tests/unit/timeline-scale.test.ts`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E02-REQ-19 | `app/styles.css:241` | timeline:92, timeline:249 | As wide as the screen at 1440, 1000, 768 and 360 px, below the date buttons |
| E02-REQ-20 | `app/time/Timeline.tsx:75` | timeline:48 | The first and last dates and the selected date in all six eras |
| E02-REQ-21 | `app/time/timeline-scale.ts:78` | timeline:48, scale | No date touches another date, or leaves the screen: three steps of each era at 1440, 768 and 360 px in `uk`, `en`, `pl` |
| E02-REQ-22 | `app/time/timeline-scale.ts:20` | timeline:116 | With the clock in 2030 the line ends at 2030 |
| E02-REQ-23 | `app/styles.css:241`, `app/map/EventMap.tsx` | timeline:210, timeline:269 | Clicks, drags, the wheel, taps and a finger change neither the date, the map, the address nor an open list |
| E02-REQ-24 | `app/time/Timeline.tsx:96` | timeline:106 | The crosshair moves from 1650 to 1660 |
| E02-REQ-25 | `app/time/Timeline.tsx:88` | timeline:126 | One flag at each end, with and without an event |
| E02-REQ-26 | `app/time/timeline-scale.ts:37` | timeline:171, timeline:184, scale | An event of 1650–1679 ends at 1679, and one of a single year is a dot. The event of 1480–1520 reaches the end of Medieval, then starts at the beginning of Early Modern |
| E02-REQ-27 | `app/time/Timeline.tsx:90` | timeline:126, timeline:192 | No span without an event, nor for a neighbouring state |
| E02-REQ-28 | `app/App.tsx:112`, `app/styles.css:234` | timeline:126, timeline:164 | The date (also between the buttons), the crosshair and the span have the colour of the point |
| E02-REQ-29 | `app/styles.css:296` | timeline:126 | White before the event opens and after it closes |
| E02-REQ-30 | `app/styles.css:669` | timeline:259, timeline:269, timeline:318 | Visible below a collapsed and an expanded article and below the list at 360 px |
| INV-5 | `app/locales/` | timeline:48 | BCE dates and the name of the timeline in `uk`, `en`, `pl` |

## Rulings

- The selected date stands in the row of the other dates, as the maintainer asked on 2027-01-02. The dates it would touch give way, and next to an end of the era it moves aside - the ends always show - there it can stand a little away from its crosshair.
- The span goes from the place of the first date to the place of the last one, so an event of a single year is a dot - the maintainer asked that it does not look like a long one - the last year of an event has no length of its own.
- The dots divide a step evenly where there is room, and the dates keep more space than they need - closer to the Figma design - none.
- The other dates are round years where the steps allow it: 400, 500, 600 in Medieval. The Ancient era has no round steps, so there they count from 750 BCE - easier to read - none.
- The article file now also holds the types of the event - the colour is needed before the era loads - for the ten minutes or so that a browser may keep an old article file after the deploy, opening that event could fail; not checked on the live site.
- On a wide screen the date buttons stand 20 px above the timeline, not 10 as in the design - the credits of the map reach under them on narrower windows - none.
- On a turned phone "Unselect" stands beside the date buttons, and the collapsed article is 84 px high instead of 110 - the timeline left no room above the article - less of the text shows before it is expanded.
- The first view of the map leaves room for the timeline, so Ukraine is a little smaller on a wide screen - otherwise the timeline would cover the south - none.

## Changed tests

Some tests in `list.spec.ts` and `article.spec.ts` clicked places that the timeline or the moved buttons now cover. They use other places, and an expanded article may be 75% instead of 80% of a phone's height. `content.test.ts` expects the types in the article file.

## Review

Medium: one independent reviewer, two passes, before the fixes below. Verdict: two medium findings and one low. Coverage: every changed file. Of the unchanged neighbours, `EventList.tsx`, `hover-list.ts` and `EraSelector.tsx` were read only in part.

- Fixed (medium): an event that starts later in the current year had no span (scale).
- Fixed (medium): on a short narrow screen "Unselect" covered the "Earlier date" button (timeline:300).
- Fixed (low): a long list of events could cover the top of the timeline on a wide screen (`list.spec.ts`).
- Rejected: none. The note about old article files is in the rulings.

Each fix has a test that failed before.

Found by the tests, after the review: on a small turned phone the credits could cover the selected event, because the map moved before they appeared. `app/map/EventMap.tsx` now checks again when the map has loaded (timeline:327). The reviewer did not see this fix.

## Changes after the maintainer's check

On 2027-01-02 the maintainer asked for the selected date in the lower row, a look closer to Figma, and no length for an event of a single year. This changed the layout of the dates, the dots, the flags, the crosshair and the span. All checks above ran again on the result; the independent review did not cover it. The layout of a turned phone stays as it is until the list of events exists.

Also on 2027-01-02, at the maintainer's request: the header of an article shows how long the event lasts instead of the selected date (`app/EventDates.tsx`, shared with the list of events; tested in `article.spec.ts`). The dates of an entry stay above its text.

## Left for the maintainer

1. Look at the timeline on `/uk/?date=1650`, with and without an event, also at phone width and on a turned phone.
2. Check the names of the timeline for screen readers: "Шкала часу", "Timeline", "Oś czasu".
3. After the merge, do the same on `https://ukr.fyi` and on a real phone.
