---
epic: epic-map-with-events
date: 2026-12-31
verdict: accepted
criteria: declared
headless: false
---

# Map with events: retrospective

## Epic summary

All five stories are `done`; none is pending. They shipped in pull requests #9, #16, #18, #19 and #20, and the last deployment succeeded.

| "Done when" | Evidence |
| --- | --- |
| A test event shows on `ukr.fyi` and opens its article | Live check after the last deployment |
| Two dates show matching events, shapes and text | Result of story 2; live check of 1650 and 1700 in its session |
| Crimea is part of Ukraine in three languages | Result of story 1 (E01-REQ-02, E01-REQ-03); live check in its session |
| A phone article opens collapsed, expands, collapses, closes | Result of story 3 (E01-REQ-30, E01-REQ-44) |
| Closing an article brings back every event | Result of story 3 (E01-REQ-37); live check in its session |
| Events and articles work without the base map | Live check with the tiles blocked. No automated test covers the article |
| Overlapping events merge and separate | Result of story 4; live check at 1440 and 360 px |
| Events within 10 km open as a list | Live check after the last deployment: hover and pick at 1440 px; tap and Back at 360 px, emulated |

Sources: the five tickets and results, the epic and its design, Git history, pull requests and CI runs, the rulesets of `main`, and the session logs of the epic.

The results of stories 1, 2, 4 and 5 still say `NOT VERIFIED` for live checks that were done later. They are left as written.

## What worked

- The independent review found real defects in every story, and nothing it reported was rejected.
- From story 3 on, fixes of review findings started with a failing test.
- A trial pull request with a broken event proved that the required checks block a merge.

## Environment improvements

The maintainer approved all four; they are applied together with this report.

1. **Pin Node 26.** The default Node on the development computer is 22.13.1, where `npm run check:content` fails with `ERR_UNKNOWN_FILE_EXTENSION`. This happened in the sessions of stories 1 and 2; in story 3 the old npm also rewrote the lock file. Add `.nvmrc` and `.npmrc` with `engine-strict=true`, and say in `AGENTS.md` how to switch.
2. **Let browser tests run beside a preview and a build.** They shared port 4173 with `npm run preview`, and Vite also refuses a second process of the same project in the same mode. The session of story 1 shows the port error; in stories 2, 3 and 5 the preview had to be stopped first. Use port 4174 and a mode of their own in `playwright.config.ts`.
3. **Split browser tests in CI.** They grew from 21 tests in 1.3 minutes (run 52903724863) to 92 in 4.1 to 6.4 minutes (runs 53061350611 and 53060548565), and run again on each deployment. Use three parallel parts and one final job that keeps the required name `Browser tests`.
4. **Add a short `REVIEW.md`.** Reviews and CI kept finding the same kinds of defects: widths between phone and wide screen, state left after closing or Back, and the timing and hit areas of MapLibre (results of stories 2 to 5).

No line of `AGENTS.md` was found stale.

## Optional code follow-ups

- Add a browser test that opens an article with the base map blocked.
- Turn the live check, written again by hand after each merge, into a small script or a job after the deployment.

## Verdict

Accepted: every declared condition is met. Real phones were checked only by the maintainer.
