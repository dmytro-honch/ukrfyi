---
title: "Visitors choose an era and move through time"
ticket: 1
status: built
interactive: true
review: "medium"
baseline_revision: "8db25f006f22f2be40fc857791910aecfa2269e2"
---

# Visitors choose an era and move through time: result

The story works locally. The check on `https://ukr.fyi` is `NOT VERIFIED`: it needs the merge. No real phone and no Safari was used.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 54 files, `npm run typecheck` and `npm run build` pass, `npm test`: 233 passed, `npx playwright test --workers=8 --retries=1`: 126 passed without a retry, against the built site with the real base map. In the table, "time" is `tests/browser/time.spec.ts`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E02-REQ-01 | `app/time/EraSelector.tsx:62` | time:43 | "Ранній новий час" at 1650 |
| E02-REQ-02 | `app/time/EraSelector.tsx:74` | time:43 | Six eras with their from and to dates; the last one lasts to the present |
| E02-REQ-03 | `app/view.ts:129` | time:59 | Medieval opens at 375 |
| E02-REQ-04 | `app/view.ts:134` | time:59, time:74, time:86 | The article closes and the event leaves the address, also for a picked event; the open era changes nothing |
| E02-REQ-05 | `app/time/EraSelector.tsx:30`, `app/time/EraSelector.tsx:36` | time:95 | `Esc`, the selector, the article, its ✕ and the event on the map close only the list |
| E02-REQ-06 | `app/time/DateButtons.tsx:38` | time:153 | The date stands between the buttons and follows each step |
| E02-REQ-07 | `shared/eras.ts:48` | time:127, unit `events-at.test.ts` | 9000 BCE, 650 BCE, 400, 1510, 1805, 1992; 50 BCE and 50 CE are neighbours |
| E02-REQ-08 | `app/App.tsx:94` | time:127 | The map shows exactly the events of the new date in all six eras |
| E02-REQ-09 | `app/time/DateButtons.tsx:92` | time:153, time:177, time:425 | Several steps in 2 seconds, then a stop; the map shows the events of the last date; also with a finger |
| E02-REQ-10 | `shared/eras.ts:48` | time:140, unit `events-at.test.ts` | All five borders in both directions; the selector names the new era |
| E02-REQ-11 | `app/time/date-moves.ts:20` | time:195, time:225, unit `date-moves.test.ts` | The date stays within the event |
| E02-REQ-12 | `app/view.ts:163` | time:225 | The event of 1480–1520 stays open from 1475 to 1500 |
| E02-REQ-13 | `app/time/DateButtons.tsx:117` | time:195, time:244 | Inactive at the ends of an event, at 10000 BCE and at the current year (fixed clock) |
| E02-REQ-14 | `app/time/DateButtons.tsx:63` | time:195, time:244, time:419 | The reason shows on hover, focus, press and tap, and differs by case |
| E02-REQ-15 | `app/view.ts:163` | time:263 | Each step is in the address; Back leaves the site |
| E02-REQ-16 | `app/styles.css:558` | time:380, time:445, time:478 | At 360 px the buttons are visible and work below a collapsed and an expanded article and below the list |
| E02-REQ-17 | `app/view.ts:40` | time:291, unit `app.test.ts` | 1655 and 1655-03 open 1650, also in the address |
| E02-REQ-18 | `app/App.tsx:61` | time:299 | The map at 1700 with its events, a message, no article |
| INV-4 | `app/view.ts:163` | time:263 | The copied address opens the same date and era |
| INV-5 | `app/locales/` | time:527, unit `app.test.ts` | Eras, buttons and reasons in `uk`, `en`, `pl` |

## Rulings

- A click outside the open list of eras only closes it: it does not reach the map, the article or a date button - E02-REQ-05 says "only", and a click on the selected event would otherwise close the article - one more click for the visitor. The list of events (E01) lets such clicks through.
- A press of a date button keeps the list of events open while the map still has its icon - E02-REQ-16 asks for working buttons below the list - none.
- The message about an event that does not exist at the date goes away when the visitor changes the date - it is about that date only - none.
- While the selected event is not loaded, both buttons are inactive and say so - the app does not know yet where the event ends - if the article and the era both fail, the visitor retries or unselects the event.
- The article file now also holds the end of the event - a link and the buttons need it before the era loads - none.
- At phone width the messages stand below the era selector, and an expanded article covers them - there is no room beside the selector - none.
- The wording of the reasons and of the message, in `app/locales/`, is new - no document gives it - a change of texts.

## Changed tests

Dates between two steps no longer stay in the address, so `article.spec.ts` and `app.test.ts` use the steps. In `list.spec.ts` the list on a phone ends at the date buttons, not at the bottom of the screen. `content.test.ts` expects the end in the article file.

## Review

Medium: one independent reviewer, two passes. Verdict: three low findings. Coverage: every assigned file, before the fixes below.

- Fixed (low): crossing the border of an era moved the map back to the selected event (time:312).
- Fixed (low): on a turned phone a message covered the top of "Unselect" (time:403).
- Fixed (low): a click on an old icon just after a change of era threw an error (time:327).
- Rejected: none.

Each fix has a browser test that failed before.

- Not verified: old Safari versions may refuse more than 100 address changes in 30 seconds. The date would go on, and the address could stay behind after a hold of more than about 13 seconds.

## Separate problem, fixed at the maintainer's request

`list.spec.ts` "the list stays on a narrow screen beside an article" failed at times, also before this story (2 of 15 runs). A new list of events stood in the corner of the screen for a moment before it got its place, and could take a click there. `app/list/ListPopup.tsx:28` now places the list before the browser draws it. Before the fix 34 of 40 runs passed, after it 40 of 40. All checks above passed again after this change. The independent review did not cover it.

## Left for the maintainer

1. Look at the selector and the buttons on `/uk/?date=1475`, also at phone width.
2. Check the Ukrainian and Polish texts of the reasons.
3. After the merge, do the same on `https://ukr.fyi`, and hold a date button on a real phone.
