<!-- Verified 2026-12-28 against 3d079ab. -->

# ukrfyi

Chronological map of Ukraine for anyone interested in Ukrainian history, to make its chronology understandable.
Part 1 is the timeline map; Part 2 is a form for contributing content to it.
React and TypeScript, static frontend, data in JSON files, deployed to GitHub Pages. No application code yet.

## Policy

- Never push to `main`; open a PR and leave approval and merging to the maintainer.
- The app is static and its data lives in JSON files in this repo; do not add a database or app backend.
- Never put tokens or secrets in the frontend or the repo; everything deployed is public.
- Historical content (events, dates, descriptions) comes from verified authors. Never invent or alter it; use clearly fake placeholders when code needs sample data.
- The Part 2 form sends data to an intake service (Discord bot or Cloudflare, not chosen yet) that validates it, holds the GitHub token and opens a PR into a translation branch (for example `translate`, not `main`). Content reaches `main` only after the maintainer translates and approves it.

## Where things are

- Building or changing UI: read `design/figma/README.md`, not the Figma MCP (free plan). Go to Figma only if the maintainer says the design changed.
- Adding an icon: use `design/icons/README.md`.
- Working on the map: use a ready-made map solution (not chosen yet); the Figma map and its assets are reference only.
- Planning documents and tickets: `_bmad-output/`.

## Running and verifying

- TODO: no build, test or lint commands yet (stack: React, TypeScript). Add them when the app is scaffolded.

## Conventions that differ from defaults

- Write code, comments, docs, commits, PRs and BMad output in English.
- Follow the design as a guide; pixel-exact reproduction is not required.
- The UI is in Ukrainian, English and Polish, with more languages possible later: keep UI strings in translation resources, never hardcoded.
- Authors write content in Ukrainian; the maintainer makes the translations. Do not translate content unless asked.
