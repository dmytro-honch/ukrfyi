---
title: "Chronological Map of Ukraine"
template: prd
label: "Initiative PRD"
version: 1.5.0
status: final
created: "2026-12-28"
updated: "2026-12-29"
sources:
  - ../../../AGENTS.md
  - ../../../design/figma/README.md
  - ../../../design/figma/view@2x.png
---

# Chronological Map of Ukraine

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)
- [Assumptions](#assumptions)

## Problem and users

For the maintainer, architects and coding agents. Builds on [AGENTS.md](../../../AGENTS.md) and the [design snapshot](../../../design/figma/README.md).

It is hard to understand the history of Ukraine without its chronological context, so very few people understand it well. This product is a chronological map that gives that context. It is for anyone interested in Ukrainian history.

Visitors arrive from external resources and through direct links.

It has two parts: the timeline map (Part 1) and a form for contributing content to it (Part 2). Verified authors write the content in Ukrainian. The maintainer translates it with AI.

## OKRs

Not defined yet. The maintainer will define what success means (OQ-5).

## Scope and non-goals

In the first release. It does not ship without all of these:

- A working map with a timeline at the bottom.
- Navigation by language, time and event through URL parameters.
- A contribution form that opens a GitHub pull request, with verification and server-side token injection.

Constraints:

- Interface in Ukrainian, English and Polish, open to more languages.
- A static frontend (React, TypeScript) on GitHub Pages with data in JSON files.
- A ready-made solution for the map and its markers, for example OpenStreetMap if it is free. The Figma design is a guide, not a pixel-exact target.
- Authors open the form at a separate address that nothing on the site links to.

Also in the first release: the event list and the filters.

Later:

- Search. It may be added.
- The other buttons in the design. Their functions are not defined yet.

Never: visitor accounts and comments.

## Invariants

- **INV-1 — Reviewed content:** The product shall publish content only from the `main` branch, through pull requests that the maintainer approves.
- **INV-2 — No exposed secrets:** The frontend and the repository shall not contain tokens or secrets.
- **INV-3 — Verified authors:** IF a submission does not come from a verified author, THEN the intake service shall reject it.
- **INV-4 — Addressable view:** The app shall keep the language, the period, the filters, the selected date and the selected event in the URL.
- **INV-5 — Translatable interface:** The app shall take every interface string from translation resources.
- **INV-6 — Translated before publishing:** IF a content item lacks a translation in a supported language, THEN the maintainer shall keep the item out of `main`.

## Shared nouns and seams

| Noun | What it is | Record |
|---|---|---|
| Era | A named period, such as Prehistoric or Ancient, with a from and to date | JSON |
| Event | Something with a time span, a type and general information | JSON |
| Event type | Scientific, cultural, military, social, economic, notable people | JSON |
| Dated entry | What an event's article says at a specific date | JSON |
| Map shape | Where an event appears on the map | JSON |
| Selected date | The date the visitor is looking at | Page state, URL |
| Submission | Content an author sends. States: received, pull request into the translation branch, translated, merged into `main` | Intake service, then GitHub |

A map shape is a point or an area. It can change over time. A source is optional for an event; authors are expected to give sources.

Eras and their timeline steps:

| Era | From | To | Step, years |
|---|---|---|---|
| Prehistoric | 10000 BCE | ~750 BCE | 1000 |
| Ancient | ~750 BCE | 375 CE | 100 |
| Medieval | ~375 | ~1500 | 25 |
| Early Modern | ~1500 | ~1800 | 10 |
| Modern | ~1800 | 1991 | 5 (may change) |
| Contemporary | 1991 | present | 1 |

## Journeys

- **UJ-1 Visitor:**
  1. Arrives from an external resource or a direct link (E04).
  2. Picks an era, which sets the timeline range and the event list (E02, E03).
  3. Moves the selected date with the buttons above the timeline (E02).
  4. Sees on the map everything happening at that date (E01).
  5. Optionally picks an event from the list, sees its span on the timeline and reads its article for the selected date (E03, E02, E01).
- **UJ-2 Author:** opens the unlinked form address and creates or edits an event (E05). The intake service opens a pull request into a translation branch (for example `translate`). The maintainer translates the content and then merges it into `main`.

```mermaid
flowchart LR
  A[Verified author] --> F[Form]
  F --> S[Intake service: verify, add token]
  S --> T[Pull request into translation branch]
  T --> R[Maintainer translates and approves]
  R --> M[main]
  M --> P[GitHub Pages]
```

## Capabilities Matrix

OKRs are not defined yet (OQ-5).

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 **Map of events** | See events on the map and read about them | E01 | OQ-5 |
| CAP-2 **Time navigation** | Choose an era and move through time | E02 | OQ-5 |
| CAP-3 **Finding events** | List and filter events | E03 | OQ-5 |
| CAP-4 **Shareable views in three languages** | Open the same view from a link | E04 | OQ-5 |
| CAP-5 **Author contribution** | Create and edit events through the form | E05 | OQ-5 |

## Epic map

E01 comes first: it tests the map solution and the data format, which the other epics depend on. Its first version uses a few clearly fake test events and deploys to GitHub Pages.

### E01: Map with events
Owns CAP-1. A visitor sees on the map everything happening at the selected date and reads about an event.
Done when: a published event from JSON shows on the deployed map and opens its article.
Needs: nothing.

Saved for this epic:
- With no event selected, the map shows everything happening at the selected date.
- "At the selected date" means every event that overlaps the period from the selected date to the next timeline step. With 1650 selected and a 10-year step, that is 1650-1659.
- Dates can be more precise than a year (month and day) in the data and the article.
- An event shows as a point, an area or both. When there is no newer data for a date, the map keeps the older data. When there is an update, the map shows the update.
- With an event selected, an article on the right describes it at the selected date. If there is no data for that date, it shows the general information about the event.

### E02: Timeline and eras
Owns CAP-2. A visitor chooses an era and moves through time.
Done when: in each era the buttons move the date by that era's step and the map follows.
Needs: E01.

Saved for this epic:
- The timeline is at the bottom. A selector at the top chooses the era, which changes the timeline's from and to dates and the event list.
- For now, only the buttons above the timeline change the date. The timeline itself does not.
- The timeline shows the from and to dates.
- A period filter shows as flags and colour, darker outside the period.
- A selected event shows its span on the timeline. Without a selected event, events do not show on the timeline.
- A crosshair marks the current date.
- Each era has its own step (see the era table). The design shows 100-year dates in the prehistoric era by mistake: the step there is 1000 years and the visitor cannot move by 100.

### E03: Event list and filters
Owns CAP-3. A visitor finds an event and narrows what is listed.
Done when: a filter changes the list and the map in the same way.
Needs: E01, E02.

Saved for this epic:
- The list is under the era selector. Picking an event highlights it on the timeline.
- An icon at the top hides the list.
- The filter opens above the list. It filters events by type and by a from and to period.
- Filters apply to the list and to the map.

### E04: Direct links and languages
Owns CAP-4. A link opens the same language, period, filters, date and event for whoever follows it.
Done when: a copied link shows the same view in another browser, in each of the three languages.
Needs: E01, E02, E03.

### E05: Contribution form
Owns CAP-5. A verified author submits content that arrives as a pull request into the translation branch.
Done when: an event created in the form appears on the site after translation and merge.
Needs: E01 (data format).

Saved for this epic:
- The form creates new events and edits existing ones, working with their JSON.
- The author can draw the event's area in the form. The field is optional, because drawing can cause problems.

## Deferred decisions and risks

| ID | Question | Owner | Needed by |
|---|---|---|---|
| OQ-1 **Intake service** | Discord bot or Cloudflare service for form submissions? | Maintainer, with architecture | Before Part 2 is built |
| OQ-2 **Map solution** | Which ready-made map solution? | Architecture | Before Part 1 is built |
| OQ-3 **Mobile** | What does the app do on mobile screens? The design does not cover them. | Maintainer | Before Part 1 is built |
| OQ-4 **Author verification** | How does the intake service know a submission comes from a verified author? | Maintainer, with architecture | Before Part 2 is built |
| OQ-5 **Success measure** | What must be true after release to call it a success, and how is it measured? The maintainer will define this. | Maintainer | Before release |
| OQ-6 **Event without a shape** | The area field in the form is optional. Does an event need at least a point, or can it appear in the list only? | Maintainer | Before E01 is built |

**Risks**

- **Unlinked form address:** an unlinked address does not protect the form, because anyone who learns it can submit. The intake service needs to verify the author (OQ-4).
- **Ready-made map:** standard OpenStreetMap tiles show present-day borders and labels, and the public tile server has a usage policy with no availability guarantee. Architecture checks this under OQ-2.
- **One translator:** every item waits for the maintainer to translate it before publication, and a new language needs all published content translated first.

## Assumptions

Inferred during drafting and accepted only as part of a general approval. Confirm each one when its epic is refined.

- **Nouns:** the shared nouns table, including dated entries and map shapes.
- **Order:** E01 comes first, with fake test events and a GitHub Pages deploy.
- **Done when:** the completion check of E01 to E05.
- **Date precision (E01):** data and articles can hold month and day.
- **Timing:** when OQ-3 (mobile) and OQ-5 (success measure) are needed.
- **Translator risk:** the "One translator" risk.
