---
title: "Chronological Map of Ukraine"
template: arch-spine
label: "Architecture Spine"
version: 1.1.0
status: final
created: "2026-12-29"
updated: "2026-12-31"
sources:
  - ../../../AGENTS.md
  - ../initiative-chrono-map.md
  - ../prd-chrono-map/prd-chrono-map.md
  - ../../../design/figma/README.md
  - ../../../design/icons/README.md
---

# Chronological Map of Ukraine

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Coupling radar](#coupling-radar)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

Serves [the initiative](../initiative-chrono-map.md) and builds on [its PRD](../prd-chrono-map/prd-chrono-map.md). The PRD's invariants bind this document: reviewed content (INV-1), no exposed secrets (INV-2), verified authors (INV-3), addressable view (INV-4), translatable interface (INV-5), translated before publishing (INV-6). The PRD defines no OKRs yet, so no decision here is checked against numeric bounds.

There is no application code. The repository holds the design snapshot, the icons and planning documents.

## Coupling radar

| Signal in the PRD | Epics it couples |
|---|---|
| One rule decides which events overlap the selected date and step | E01, E02, E03 |
| Filters apply equally to the list and the map | E01, E03 |
| Date (which sets the era), filters and event live in the URL | E01, E02, E03, E04 |
| The form reads and writes the same event JSON the map shows | E01, E05 |
| Content needs three languages before `main` | E04, E05 |

## Design paradigm and boundaries

A static React app over content that a build step validates and splits. A small shared core holds the rules that the app, the build and the intake service must agree on.

```mermaid
flowchart LR
  subgraph repo[This repository]
    C[content: event files]
    B[build: validate and split]
    A[app: map, timeline, list, article]
    F[form: unlinked page of the site]
    K[shared: event format, dates, eras]
    W[intake: Worker]
  end
  B --> C
  B --> K
  A --> K
  F --> K
  F -->|submits to| W
  W --> K
  A --> G[Generated era and event files]
  B -->|writes| G
  A --> O[OpenFreeMap]
  W --> H[GitHub]
  W --> I[R2: images]
  A --> I
```

Arrows point from a part to what it uses, except the one marked "writes". `shared` depends on nothing else in the repository. Only the form calls the intake service; the visitor app never does.

## Invariants and decisions

### AD-1 — MapLibre GL draws an OpenFreeMap base map

- **Binds:** E01, E02, E03, E05
- **Prevents:** Two map libraries, and base map labels fixed to one language.
- **Rule:** Every map in the product uses MapLibre GL with OpenFreeMap vector tiles and a map style kept in this repository. The tile address is configuration.
- **Why:** The tiles carry Ukrainian, English and Polish names and need no key or server. OpenFreeMap gives no availability guarantee; the same data can be self-hosted.

### AD-2 — The base map shows modern borders

- **Binds:** E01, E05
- **Prevents:** Historical borders ending up in the base map instead of in content.
- **Rule:** The base map shows modern country borders and, inside Ukraine, modern oblast borders and cities. Every historical border is an event's map shape. History is the subject: modern borders are a quiet background, and historical borders stand out over them.

### AD-3 — Crimea is part of Ukraine on the base map

- **Binds:** E01, E05
- **Prevents:** The default rendering, where OpenStreetMap data marks a disputed border at Perekop and names Crimean cities in Russian.
- **Rule:** The map style hides boundary lines claimed by Russia, draws the Autonomous Republic of Crimea with the ordinary oblast border, and labels places from the interface language's name field, never the default name.

### AD-4 — A state is an event

- **Binds:** E01, E02, E03, E05
- **Prevents:** A second data model for states.
- **Rule:** A state, such as the Hetmanate, is an event whose map shapes and dated entries change over time. A neighbouring state shown only for context is an event of a separate map-only type. It never appears in the event list, on the timeline or in the article panel. A visitor cannot select it, and the filters neither offer it nor hide it.

### AD-5 — One JSON file per event

- **Binds:** E01, E03, E04, E05
- **Prevents:** Translations, dates and shapes of one event drifting apart in separate files.
- **Rule:** One file holds everything about one event except its image files: types, dates, map shapes, dated entries and the texts in every supported language. A submission needs only the Ukrainian texts; a merge needs all languages (AD-11). The form, the pull request and the site build all use this format.

### AD-6 — The build splits content by era

- **Binds:** E01, E02, E03, E04
- **Prevents:** A visitor downloading thousands of events to see one date.
- **Rule:** The site build validates the event files and generates the files the app loads: for each era, an index with the data that the map, list and filters need; for each event, a file with its article, loaded when the visitor opens the event, and the pages described in AD-12. An event that spans several eras is in the index of each. Generated files are not committed.
- **Why:** The maintainer expects thousands of events spread over time.

### AD-7 — Cloudflare Worker with author tokens takes submissions

- **Binds:** E05
- **Prevents:** A GitHub token in the browser, and submissions from anyone who learns the form's address.
- **Rule:** A Cloudflare Worker is the intake service. The maintainer gives each author a personal random token and can revoke it at any time. The author enters the token in the form, and the form sends it with the submission. The Worker checks the token and validates the event before it opens a pull request that names the author. The Worker stores only hashes of author tokens. An author token gives no access to GitHub; only the Worker holds the GitHub token.
- **Why:** Authors need no account and the product collects no email addresses. The free plan covers 100,000 requests a day.

### AD-8 — Simplified mobile layout in the first release

- **Binds:** E01, E02, E03, E04
- **Prevents:** Direct links that open to an unusable page on a phone.
- **Rule:** On a phone the map fills the screen, and the event list with filters and the article open as panels over it. Desktop and mobile share the same components and state. How the panels open and close is a UX decision.

### AD-9 — The timeline only informs

- **Binds:** E02, E04
- **Prevents:** Small touch targets, and gestures that compete with moving the map.
- **Rule:** The timeline shows the whole era in the width of the screen and takes no input on any device. Only the left and right buttons change the date; holding a button keeps moving it. The timeline limits how many dates it draws to what fits the screen width, and always shows the era's from and to dates and the selected date.

### AD-10 — Every event has a point

- **Binds:** E01, E03, E05
- **Prevents:** Events that a visitor can list but not find on the map.
- **Rule:** An event has at least one point. Areas are optional. Validation rejects an event without a point.

### AD-11 — Translate each event in its own pull request

- **Binds:** E04, E05
- **Prevents:** One untranslated event blocking every other event in the shared translation branch.
- **Rule:** The intake service opens one pull request per submission into `translate`. The maintainer adds the translations in that pull request. A check blocks the merge until every supported language is present, so `translate` can always merge into `main`. The maintainer publishes by merging `translate` into `main` through a pull request.

### AD-12 — The URL holds the view, with a page for each event

- **Binds:** E01, E02, E03, E04
- **Prevents:** Each epic keeping its own copy of the view, and event links that show no title in messengers and search engines.
- **Rule:** Language and event are in the path, for example `/uk/events/<event-id>/`. Date and filters are query parameters. The era has no parameter: the selected date sets it, and a date on the border of two eras belongs to the later one. The site build writes a small HTML page for each event in each language, with the event's title and description for link previews; every such page starts the same app. Components read the view from one shared module and change it only through that module.
- **Why:** GitHub Pages serves only files that exist, and link previews read the HTML without running the app.

### AD-13 — The form is a page of this site

- **Binds:** E05
- **Prevents:** A second frontend hosted outside this project.
- **Rule:** The form is built and deployed with the site on GitHub Pages, at an address on `ukr.fyi` that nothing links to. It submits to the Worker on a subdomain of `ukr.fyi`. The Worker accepts browser requests only from the site's own origin. Anyone who finds the form can open it, but the Worker accepts a submission only with a valid author token.

### AD-14 — Images live in Cloudflare R2

- **Binds:** E01, E05
- **Prevents:** Outgrowing the 1 GB limit of GitHub Pages, and unapproved images becoming public.
- **Rule:** The event format supports optional images from the first version. Each image has a reference, a caption in every supported language, an author, a source and a license. The files live in R2, not in this repository. An uploaded image stays private until its event is merged into `main`.
- **Why:** Adding images later would send authors back through thousands of finished events.

## Consistency conventions

| Concern | Convention |
|---|---|
| Dates | Text: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, with a leading minus for BCE. The year has at least four digits: `-0750` is 750 BCE, `-10000` is 10000 BCE. There is no year 0. A date without a day or month means the whole month or year. Only `shared` parses, compares, steps and formats dates. |
| Calendar | New style (Gregorian). Dates before 15 October 1582, when the Gregorian calendar did not exist, stay as the sources give them. |
| Overlap | An event is on the map when its span overlaps the period from the selected date up to, but not including, the next step. One function in `shared` decides this. |
| Eras | One list in `shared` holds each era's from date, to date and step. Steps count from the era's start by the number of the year, so 50 BCE is followed by 50 CE. A selected date is always a step: any other date becomes the step that contains it. |
| Event ID | A permanent lowercase Latin slug. It is the file name and the URL value, and it does not change when the title does. |
| Coordinates | GeoJSON order: longitude, latitude. |
| Languages | Codes `uk`, `en`, `pl`. Interface text lives in translation resources, content text in the event file. |
| Test data | Clearly fake and marked as test content, never plausible history. |

## Stack

Current versions in the npm registry and on nodejs.org on 2026-12-29.

| Name | Version |
|---|---|
| Node.js | 26 (LTS) |
| TypeScript | 7.1.2 |
| React | 19.3.1 |
| Vite | 8.4.6 |
| maplibre-gl | 6.23.1 |
| i18next / react-i18next | 27.2.17 / 18.0.5 |
| Zod (event format and validation) | 4.6.7 |
| Vitest | 5.1.2 |
| Playwright | 1.66.1 |
| Wrangler (Worker deployment) | 4.177.0 |

## Structural seed and operations

```text
content/events/   one JSON file per event
shared/           event format, dates, eras, overlap rule
build/            validates content, writes the era and event files
app/              the React app, the form page and the map style
intake/           the Cloudflare Worker
```

```mermaid
erDiagram
  ERA }o--o{ EVENT : "overlaps in time"
  EVENT }o--|{ EVENT_TYPE : "has, in order"
  EVENT ||--|{ MAP_SHAPE : "appears as"
  EVENT ||--o{ DATED_ENTRY : "is described by"
```

- **Checks:** every pull request runs type checks, tests and content validation.
- **Site deployment:** GitHub Actions builds and deploys to GitHub Pages on a merge to `main`. There is no other environment; developers preview locally.
- **Intake deployment:** the maintainer deploys the Worker. Its GitHub token is a Cloudflare secret limited to this repository.
- **Repository:** private today. It becomes public before the first deployment, because GitHub Pages and protected branches need a public repository on the free plan. Submissions and their pull requests are then public before approval, and the form's address is visible in the code; the author token is what protects the form.
- **Addresses:** the site is at `ukr.fyi`, the Worker on a subdomain of it. The domain now serves an early attempt; the maintainer switches it before the first deployment.
- **Backups:** Git history holds all content except images. Images need their own copy outside R2.
- **Limits:** GitHub Pages allows a 1 GB site and about 100 GB of traffic a month. R2 stores 10 GB for free and does not charge for traffic. All services start on free plans.
- **Base map outage:** events, the timeline and articles keep working without the base map.

## Contract index

| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Event file format | To be written | E01 | `shared/` |
| Generated era and event files | To be written | E01 | `build/` |
| Date and overlap rules | To be written | E01 | `shared/` |
| URL parameters | To be written | E01 starts it, E04 completes it | `app/` |
| Submission request | To be written | E05 | `intake/` |

## Capability map

| Epic | Lives in | Governed by |
|---|---|---|
| E01 Map with events | `app`, `shared`, `build`, `content` | AD-1 to AD-6, AD-8, AD-10, AD-12, AD-14 |
| E02 Timeline and eras | `app`, `shared` | AD-4, AD-6, AD-8, AD-9, AD-12 |
| E03 Event list and filters | `app` | AD-4, AD-5, AD-6, AD-8, AD-10, AD-12 |
| E04 Direct links and languages | `app` | AD-5, AD-6, AD-8, AD-9, AD-11, AD-12 |
| E05 Contribution form | `app`, `intake`, `shared` | AD-1 to AD-5, AD-7, AD-10, AD-11, AD-13, AD-14 |

## Explicitly deferred decisions

| Decision | Owner | Revisit when |
|---|---|---|
| Exact fields of the event file, including approximate and open-ended dates | E01 | E01 is designed |
| Which language and date open when the link names none, the preview image, and what a link with invalid values shows | E04 | E04 is designed |
| Drawing tool for areas in the form | E05 | E05 is designed |
| Editing an event that already has an open pull request | E05 | E05 is designed |
| How an approved image becomes public, and image size limits | E05 | E05 is designed |
| Where the image backup lives | Maintainer | The first real image is uploaded |
| Self-hosting the map tiles | E01 | OpenFreeMap becomes unreliable |
| Splitting an era's index further | E01 | An era loads slowly on a phone |

## Open questions

- **Success measure:** the PRD defines none (OQ-5), so the site has no analytics yet. The maintainer decides before release.
