<!-- Verified 2026-12-28 against 3d079ab. -->

# ukrfyi

Chronological map of Ukraine for anyone interested in Ukrainian history, to make its chronology understandable.
Part 1 is the timeline map; Part 2 is a form for contributing content to it.
React and TypeScript, static frontend, data in JSON files, deployed to GitHub Pages.

## Policy

- Never push to `main`; open a PR and leave approval and merging to the maintainer.
- The app is static and its data lives in JSON files in this repo; do not add a database or app backend.
- Never put tokens or secrets in the frontend or the repo; everything deployed is public.
- Historical content (events, dates, descriptions) comes from verified authors. Never invent or alter it; use clearly fake placeholders when code needs sample data.
- The Part 2 form is an unlinked page of this site. It sends data to a Cloudflare Worker that checks the author's personal token, validates the data, holds the GitHub token and opens one PR per submission into `translate`, not `main`. The maintainer translates in that PR; content reaches `main` only after the maintainer approves it.
- On the map, Crimea is part of Ukraine.

## Where things are

- Building or changing UI: read `design/figma/README.md`, not the Figma MCP (free plan). Go to Figma only if the maintainer says the design changed.
- Adding an icon: use `design/icons/README.md`.
- Designing or building anything: read the architecture first, `_bmad-output/initiative-chrono-map/arch-spine-chrono-map/arch-spine-chrono-map.md`.
- Working on the map or the event format: MapLibre GL with OpenFreeMap; read `_bmad-output/initiative-chrono-map/tickets/epic-map-with-events/arch-epic-map-with-events/arch-epic-map-with-events.md`. The Figma map and its assets are reference only.
- Event files: `content/events/<id>.json`; the format and its rules are in `shared/event.ts`. An ID that starts with `test-` marks test content: while there is any, the site shows a notice and is not indexed.
- Ukraine's territory on the map: `app/map/ukraine-units.json`, made by `scripts/make-territory.py`. Do not edit it by hand.
- Planning documents and tickets: `_bmad-output/`.

## Running and verifying

- Node.js 26; an older one breaks the checks and the lock file. If `node -v` is older: `. ~/.nvm/nvm.sh && nvm use`.
- `npm ci`, then `npm run dev`; open `/uk/?date=1650`.
- Before a pull request: `npm run check:content`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:browser`.
- Browser tests build the site from their own events in `tests/browser/events/`. They need Chrome and the network: they load the real base map.
- A merge into `main` deploys the site. The same checks run first.

## Conventions that differ from defaults

- Write code, comments, docs, commits, PRs and BMad output in English.
- Follow the design as a guide; pixel-exact reproduction is not required.
- The UI is in Ukrainian, English and Polish, with more languages possible later: keep UI strings in translation resources, never hardcoded.
- Authors write content in Ukrainian; the maintainer makes the translations. Do not translate content unless asked.
