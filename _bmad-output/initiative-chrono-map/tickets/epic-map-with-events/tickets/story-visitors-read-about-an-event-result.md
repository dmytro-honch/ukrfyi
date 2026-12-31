---
title: "Visitors read about an event"
ticket: 3
status: done
interactive: true
review: "medium"
baseline_revision: "aae8cc8545a8e53d154e70ebbc80760820dcc296"
---

# Visitors read about an event: result

The story is merged in pull request #18 and works on `https://ukr.fyi`, checked there in Chrome on 2026-12-31. Swipes on a real phone are `NOT VERIFIED`; the maintainer approved the story.

## Verification & AC Proof

On Node 26: `npm run check:content` accepts 24 files, `npm run typecheck` and `npm run build` pass, `npm test`: 177 passed, `npm run test:browser`: 56 passed against the built site with the real base map. In the table, "browser" is `tests/browser/article.spec.ts` and "unit" is `tests/unit/`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E01-REQ-19 | `app/map/EventMap.tsx:59` | browser:34 | The article opens from a point and from an area |
| E01-REQ-20 | `app/view.ts:97` | browser:34 | The address becomes `/uk/events/test-culture/?date=1650` |
| E01-REQ-21 | `app/map/event-at.ts:43` | browser:57 | Two overlapping points: the nearer one. Point before area. The smaller of two areas |
| E01-REQ-22 | `app/map/event-at.ts:52` | browser:76 | The article and the address do not change, with and without a selection |
| E01-REQ-41 | `app/map/event-at.ts:52` | browser:76 | As above, on the empty map |
| E01-REQ-43 | `app/view.ts:48` | unit `app.test.ts` | An event of 1648 picked at 1700 selects 1640 |
| E01-REQ-33 | `app/App.tsx:35` | browser:94 | Only the event and the neighbouring state stay |
| E01-REQ-32 | `app/map/event-features.ts:58` | browser:94 | The name of the event is on the map |
| E01-REQ-34 | `app/article/ArticlePanel.tsx:67` | browser:309 | The button stands on the free part of the map, clear of the article and the credits |
| E01-REQ-23 | `shared/events-at.ts:17`, `app/article/ArticleText.tsx:18` | browser:106, browser:120, unit `events-at.test.ts` | One entry in 1650, two in date order in 1660. Bold and a link show; `<script>` and `onerror` do not run |
| E01-REQ-24 | `app/article/ArticleBody.tsx:28` | browser:106 | 1670 shows the general description |
| E01-REQ-25 | `app/article/ArticleBody.tsx:31` | browser:131 | The image loads from `images.ukr.fyi` with caption, author, source and license |
| E01-REQ-40 | `app/styles.css:164` | browser:295 | The header keeps its place at 1440 and 360 px |
| E01-REQ-27 | `app/App.tsx:102` | browser:149 | A message with a button; the article after a retry |
| E01-REQ-26 | `build/pages.ts:29` | browser:418, unit `content.test.ts` | The article in `uk`, `en`, `pl`; the HTML has the title and the description |
| E01-REQ-42 | `app/App.tsx:56` | browser:162, unit `events-at.test.ts` | The event from 1648 opens at 1640 |
| E01-REQ-28 | `app/App.tsx:113`, `build/site-plugin.ts:13` | browser:170 | 404 with the map, its events and the message. The same on `ukr.fyi` |
| E01-REQ-35 | `app/view.ts:107` | browser:266 | "Unselect" and a second click clear the selection at 1440 and 360 px |
| E01-REQ-36 | `app/App.tsx:67` | browser:266, browser:201 | ✕ and `Esc` close the article |
| E01-REQ-37 | `app/view.ts:107` | browser:266 | The other events return |
| E01-REQ-38 | `app/App.tsx:91` | browser:266 | The article closes with the selection |
| E01-REQ-39 | `app/view.ts:107` | browser:266 | The address becomes `/uk/?date=1655`: no event, the same date |
| E01-REQ-30 | `app/styles.css:245` | browser:335 | 148 px high with the title, the date and the first lines |
| E01-REQ-44 | `app/article/ArticlePanel.tsx:38` | browser:335 | The button and the header expand and collapse it |
| E01-REQ-45 | `app/article/ArticlePanel.tsx:38` | browser:365 | Emulated swipes do not move or resize the panel. On a real phone: `NOT VERIFIED` |
| E01-REQ-46 | `app/view.ts:78` | browser:284 | Back closes the article and stays on the site, at 360 and 1440 px |
| INV-4 | `app/view.ts:37` | unit `app.test.ts` | Language, date and event are in the address |
| INV-5 | `app/locales/` | browser:418, unit `app.test.ts` | Buttons and messages follow the language; every key exists in all three |
| INV-6 | `shared/event.ts` | `npm run check:content` | 24 files have all three languages; the rule is unchanged |

## Rulings

- "Phone width" is up to 767 px - the design does not say - one number in `app/styles.css`.
- After an unknown event the address becomes that of the map, and the message stays until the visitor picks an event - the selection is empty, so the event leaves the address - a reload loses the message.
- `404.html` starts the app at every address without a file, not only at unknown events - GitHub Pages allows one such page - E04 decides what other wrong addresses show.
- While a linked event without a date has not loaded, the map shows no events - its date is not known, and another date would be wrong - a failed article leaves the map empty until a retry or closing.
- An image inside a Markdown text does not show - it would have no author, source or license - an author has to use `images`.
- HTML in a text shows as plain text - the author sees the mistake - none.
- Every image takes a 3:2 frame - the text does not jump while images load - a tall image is small.
- The second click of a double click only zooms - otherwise a double click would open and close an article - two very quick clicks do not close it.
- A finger can miss a point by 16 px - points are about 12 px wide - next to a point, an area is harder to tap.
- On a phone the credits stand above the collapsed article and hide under the expanded one - the licence needs them on the visible map - none.
- Names of months and "BC" come from the browser's language data, not from the translation files - they are always correct for the language - wording follows the browser.

## Review

Medium: one independent reviewer, two passes. Verdict: two low findings, no blockers. Coverage: every assigned file, before the fixes below.

- Fixed: words of a list ran together in the description for link previews.
- Fixed: the message about an unknown event came back after the visitor closed another event that had not loaded.
- Fixed before the review, found by a browser test: closing an article quickly could leave events missing from the map, in 12 of 32 tries. MapLibre could finish an older tile last. The app now waits until the earlier events are drawn; 0 of 32 after that.
- Rejected: none.

## Left for the maintainer

1. Read the interface texts in `app/locales/`, above all the Polish ones.
2. After the merge, on `https://ukr.fyi`: click an event, open its address in another browser, change the date in it, open `/uk/events/no-such-event/`, and open `/uk/events/test-image/`.
3. On a real phone: swipe on the article, and press Back.
