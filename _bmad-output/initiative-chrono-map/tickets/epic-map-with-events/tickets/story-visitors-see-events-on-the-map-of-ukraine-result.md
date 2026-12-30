---
title: "Visitors see events on the map of Ukraine"
ticket: 1
status: built
interactive: true
review: "medium"
baseline_revision: "e0fa5862445c7587b99f7088b2c00317c3ea6f10"
---

# Visitors see events on the map of Ukraine: result

The site works locally. The deployment, the trial pull request and the live checks are `NOT VERIFIED`: they need the pull request and its merge.

## Verification & AC Proof

`npm run typecheck` passes. `npm test`: 109 passed. `npm run test:browser`: 13 passed against the built site with the real OpenFreeMap tiles. In the table, "browser" is `tests/browser/map.spec.ts` and "unit" is `tests/unit/`.

| ID | Implementation (file:line) | Executed Test / Command | Observed Result |
| --- | --- | --- | --- |
| E01-REQ-01 | `app/map/style.ts:69`, `:79`, `:98`, `:130` | browser:71, screenshots | Country borders, 27 units and cities render; the event points are the top layer |
| E01-REQ-02 | `app/map/style.ts:55`, `:69`; `app/map/ukraine-units.json` | browser:92 at zoom 3 to 10, screenshots | Crimea comes from the same fill layer as the mainland; only the unit border is at Perekop. The test fails when the filter for disputed lines is removed |
| E01-REQ-03 | `app/map/style.ts:36` | browser:157 in `uk`, `en`, `pl` | Labels follow the language, also in Crimea; no default names |
| E01-REQ-04 | `app/map/style.ts:46` | browser:212 at 360, 390 and 1440 px | Both credits are on the screen |
| E01-REQ-05 | `app/map/style.ts:55`, `:130` | browser:181 with the tile host blocked | All points and Ukraine's territory show on a plain background |
| E01-REQ-06 | `shared/event.ts:97`, `build/content.ts:17`, `.github/workflows/checks.yml` | unit `content.test.ts`, one case or more per rule | Each file is rejected with its name and the rule. That the pull request is blocked: `NOT VERIFIED` |
| E01-REQ-07 | `.github/workflows/deploy.yml` | None | `NOT VERIFIED`: runs on the first merge into `main` |
| E01-REQ-08 | `app/App.tsx:19` | browser:157 | The notice shows in each language |
| E01-REQ-09 | `build/site-plugin.ts:29` | browser:157, browser:175 | `noindex` is in the HTML of each language page; there is no `robots.txt` |
| E01-REQ-10 | `app/view.ts:13` | browser:62 | 1650 shows nine events, 1700 shows two others |
| E01-REQ-11 | `app/view.ts:32` | browser:54 | `/` becomes `/uk/?date=1650` |
| E01-REQ-12 | `shared/events-at.ts:5`, `shared/eras.ts:34` | unit `events-at.test.ts` | Every case of the ticket gives the expected result |
| E01-REQ-13 | `app/map/EventMap.tsx:75`, `shared/event-types.ts:14` | browser:54, unit `events-at.test.ts` | All eight colours match; the event with two types has its first colour, and the second when the first is hidden |
| E01-REQ-18 | `app/useEraEvents.ts:14`, `app/App.tsx:20` | browser:192 | A message with a button; the retry loads the events |
| E01-REQ-29 | `app/styles.css:33` | browser:212 at 360 and 390 px | The map fills the screen and the page does not scroll |
| INV-1 | `.github/workflows/deploy.yml` | Read | Only a push to `main` deploys |
| INV-2 | `.github/workflows/checks.yml`, `.gitleaks.toml` | gitleaks 8.30.1 on 16 commits and on `dist/` | No leaks. See the secret scan below |
| INV-4 | `app/view.ts` | browser:54, unit `app.test.ts` | Language and date are in the URL |
| INV-5 | `app/locales/` | unit `app.test.ts` | Every key exists in every language |
| INV-6 | `shared/event.ts:97` | unit `content.test.ts` | A missing or empty translation is rejected |

### Secret scan

The first scan reported 51 matches, all false: 42 SHA-256 hashes in an old BMad file manifest and nine copies of a cut-off example token in the BMad test documentation. `.gitleaks.toml` allows exactly these. A fake token in the manifest is still found.

## Rulings

- An ID that starts with `test-` marks test content - the notice and `noindex` then go away with the last test event, without a field in the format - a real event must not use this prefix.
- City labels cover cities only, not towns - OpenStreetMap names many Crimean towns in English after their Russian names, for example "Razdol'noye" - fewer labels at a close zoom.
- A date that is broken or older than the first era opens the default date - the app must not fail before E04 decides - E04 may replace it.
- Where the design leaves the format open, validation is strict, because it can be relaxed without editing files: an area is one `Polygon`, an entry needs `to`, unknown fields are rejected, an area needs a softness - story 2 or 3 may need `MultiPolygon` or an open-ended entry.
- The field that refers to an image is `file`, and a source is plain text - the design does not name them - story 3 can still rename them, because no event has an image yet.
- Browser tests load the real base map - they notice when the tiles change - an OpenFreeMap outage blocks merging and deployment until a rerun.

## Review

Medium: one independent reviewer, two passes. Verdict: no blockers. Coverage: every assigned file.

- Fixed: an area whose second ring lies outside the first was accepted.
- Fixed: browser tests depended on the published events. They now build the site from `tests/browser/events/`.
- Rejected: none. The dependency of the checks on OpenFreeMap was an observation; see Rulings.

## Left for the maintainer

1. After the checks have run once in the pull request, make `Code and content`, `Browser tests` and `Secret scan` required for `main`.
2. Open a trial pull request with a broken event file, see that it cannot merge, and close it.
3. After the merge, open `https://ukr.fyi` and check the links with 1650 and 1700, and Crimea and Perekop at several zoom levels in all three languages.
