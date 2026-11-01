# Release playtest — 1 November 2026

Sidekick Academy passes its desktop release checks after fixing two notebook defects and the GitHub Pages asset base. These are agent-operated browser checks with fresh profiles, not a pupil study.

## Fixes verified

- Deleting example 101 while viewing page two previously left an empty notebook with no previous-page control. The visible page now clamps to the remaining examples immediately.
- Adding the four-example starter pack to 1,000 player examples previously produced 1,004 examples. Autosave rejected the state, and export threw an error. The pack now explains how much room it needs and disables itself until there is space; the game-state boundary also rejects oversized updates without replacing valid examples.
- Production assets previously used domain-root URLs. Vite now emits relative URLs, including the training worker and favicon, so the game works under the repository's Pages path.

## Executed checks

- `npm test`: **26/26 passed**, including oversized-dataset rejection and existing numerical, simulation, persistence and worker-lifecycle coverage.
- `npm run build`: TypeScript and production bundling passed. The existing 724 kB uncompressed Three.js chunk warning remains; no extra runtime dependency was added.
- `npm run test:e2e`: **14/14 passed** in approximately four minutes on cached Chromium 149.0.7827.55. This extends the previous 11-test suite with a fresh-player campaign and both notebook regressions.
- The new campaign test teaches **13 examples through the visible game controls**, with no imported examples or pretrained weights, and performs four real worker training jobs. The workshop's genuine mistake improves from **2/3 to 3/3 safe crossings** after teaching and retraining. The first unseen final attempt completes **4/4 safe crossings**; completion survives reload. [Exploratory run metrics](release/natural-results.json), [ending](release/natural-final.png).
- A strict static server served only `/sidekick-academy/` from the production `dist` folder. Real demonstration, worker training, frozen autonomous run, replay and save/reload passed with **zero runtime errors or failed asset responses**. All observed assets and the worker loaded from that subpath. Development stress and performance controls were absent. [Production result](release/production-results.json), [active production game](release/production-active.png).
- Existing automated accessibility, pause/resume, keyboard, import/export, cancellation, partial-run reload and layout checks remain passing. Desktop captures were inspected at 1366×768 and 1440×900; the existing suite also checks narrow layouts.

The existing browser harness was extended rather than adding production test hooks. It drives actual controls and asserts displayed learning/progression state. Screenshots document active production play, the final completion and the reproduced paging defect; they are not cross-GPU pixel-diff baselines.

## Publication

`.github/workflows/pages.yml` installs lockfile dependencies, runs unit tests, builds and deploys only `dist` using GitHub Actions. Vite's relative base supports both local preview and the Pages repository path.

Target: https://scriptsherlock.github.io/sidekick-academy/

Publication succeeded: [GitHub Actions run](https://github.com/scriptsherlock/sidekick-academy/actions/runs/41307706066). An isolated Chromium session on the live Pages URL passed real worker training, frozen run, replay and save/reload, with no failed assets or runtime errors. [Live verification record](release/live-pages.json).

Real pupils, school devices, physical touch hardware and a full screen-reader walkthrough remain untested. This release pass does not establish classroom timing or learning gains. See [the earlier validation report](validation-report.md) for the mathematical benchmark and prior measured rendering evidence.
