# Validation report

Latest release verification: [1 November 2026 playtest](release-playtest.md), with 26 passing unit tests, 14 browser tests, a fresh-player campaign and production subpath verification. The evidence below records the earlier baseline.

Recorded 31 October 2026. Executed checks are separated from classroom and device work that has not been performed.

## Executed checks

- **25 Vitest tests passed** across mathematics, simulation, IndexedDB validation, game state, worker lifecycle and simpler-view component playback. All 51 analytical gradients were checked against finite differences. Tests also cover stable loss, seeded initialization, inference non-mutation, genuine update arithmetic, exact saved snapshots/traces, tampered trace rejection, multiple physically safe actions, cancelled/stale worker responses, reset and lighthouse persistence. A final-course test imports 440 revealed cases and verifies that a new independent run excludes their geometry.
- **11 Playwright browser tests passed**, serially in approximately 2.4 minutes, using Chromium 149.0.7827.55 from the locally cached Chromium installation. The suite covers the full seven-chapter campaign and fresh final course (4/4 safe crossings), a real untrained-model mistake and correction/retraining, demonstration → explicit worker training → frozen autonomous run → rewind → save/reload, cancellation, partial-run reload integrity, actual pause position/resume and shortcuts while buttons retain focus, 320px layout, one/1,000 examples, import/export and reset.
- Axe checks on initial controls, notebook and settings reported **zero serious or critical violations** for the tested WCAG 2 A/AA and 2.1 AA rules. This is automated coverage, not a complete accessibility certification.
- **Production build passed** with TypeScript checking. A 724 kB uncompressed Three.js vendor chunk produces Vite’s size advisory; the application and renderer helpers are split separately. The advisory is retained openly. Fonts, font licences and icon licences are bundled locally.
- Both console prototypes were separately exercised in Chromium (real training, physical run, faithful rewind, picker and reset), captured, and removed after choosing Notebook. Their screenshots and decision remain in the documentation.

Commands: `npm test`, `npm run build`, `npm run benchmark`, and `npm run test:e2e`. An explicit `PLAYWRIGHT_CHROMIUM_EXECUTABLE` was used for the cached browser. The in-app browser execution tool was unavailable; repository Playwright was the documented fallback.

## Measured model benchmark

Source: `benchmark-results.json`, produced by `npm run benchmark`. Five initialisation seeds (1, 7, 19, 31, 97) and two visible example packs were tested. Both use 240 epochs at learning rate 0.08. Evaluation covers 13 geometrically separate practice/final cases: 7 Jump, 4 Duck and 2 Continue reference labels. The JSON also separates the untouched four-case final subset. Calibration compares 80/240 epochs and learning rates 0.04/0.08 over seeds 1, 7 and 31 using practice cases only; final cases are not used to retune settings.

| Example pack | Seed | Training label accuracy | Fresh reference-action accuracy | Fresh safe crossings | Jump | Duck | Continue |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Four visible examples | 1 | 4/4 | 4/13 | 4/13 | 2/7 | 1/4 | 1/2 |
| Four visible examples | 7 | 4/4 | 6/13 | 6/13 | 4/7 | 1/4 | 1/2 |
| Four visible examples | 19 | 4/4 | 8/13 | 8/13 | 3/7 | 4/4 | 1/2 |
| Four visible examples | 31 | 4/4 | 2/13 | 2/13 | 1/7 | 0/4 | 1/2 |
| Four visible examples | 97 | 4/4 | 3/13 | 3/13 | 2/7 | 0/4 | 1/2 |
| Thirty balanced examples | 1 | 30/30 | 13/13 | 13/13 | 7/7 | 4/4 | 2/2 |
| Thirty balanced examples | 7 | 30/30 | 13/13 | 13/13 | 7/7 | 4/4 | 2/2 |
| Thirty balanced examples | 19 | 30/30 | 13/13 | 13/13 | 7/7 | 4/4 | 2/2 |
| Thirty balanced examples | 31 | 30/30 | 13/13 | 13/13 | 7/7 | 4/4 | 2/2 |
| Thirty balanced examples | 97 | 30/30 | 13/13 | 13/13 | 7/7 | 4/4 | 2/2 |

Interpretation: fitting the four demonstrations does not establish performance on new geometry; varied, balanced demonstrations improve this small measured development set. This does not prove performance on every generated course or establish classroom learning gains. Reference accuracy and safety happen to match in this benchmark but remain separate calculations because multiple actions can be safe in other scenes.

Initial/final loss and execution times for every run are in the JSON. These are Node development measurements, not browser rendering or pupil measurements. The benchmark ran on Node v24.15.0, Windows x64. Available hardware identification: 12th Gen Intel Core i5-12500H, 16 logical processors, approximately 15.7 GiB total RAM, Windows_NT 10.0.26300. CIM GPU identification was denied; a later browser WebGL query reported Intel Iris Xe through ANGLE/Direct3D11, recorded below.

## Rendered review and measured performance

Desktop (1440px), mobile (390px) and network notebook screenshots were captured and visually inspected: [desktop](preview-desktop.png), [mobile](preview-mobile.png), [notebook](preview-notebook.png). The 320px test confirms all three action targets are at least 44×44px and the page has no horizontal overflow. The simpler view uses the same simulator and network; its pause/resume position is asserted in browser and component tests.

[render-performance.json](render-performance.json) records 180 consecutive requestAnimationFrame intervals beginning during a 3D autonomous run at 1440×1080. Hardware: Intel Core i5-12500H, 16 logical processors, 15.69 GiB RAM, Windows 10.0.26300; the browser reported Intel Iris Xe via ANGLE/Direct3D11. Mean interval **8.42 ms**, median **8.3 ms**, p95 **8.5 ms**; **0/180 intervals above 25 ms** and **0 above 50 ms**. The most recent three-second renderer callback measured approximately **115.7 FPS**, **91 draw calls** and **17,536 triangles**. These are one headless desktop session’s observations, not a school-device or physical-touch claim.

The renderer caps DPR at 1.5 and shadow maps at 1024², uses small procedural meshes, and changes Three.js refs outside React on each frame. Training runs in a worker. Source review found no layout-driven animation or React state updates on every simulation frame. The measured sample did not justify speculative extra GPU layers or visual degradation.

## Integration issues resolved

| Finding | Resolution and evidence |
| --- | --- |
| Scene identity changed during unrelated renders | Memoised courses/scenes and physical-value dependencies; actual pause position and subsequent scene completion pass |
| Tiny fresh-course offsets | Replaced with substantive seeded physical dimension changes; meaningful combination scene and unseen geometry tests pass |
| Pale labels and incorrect ARIA role | Increased contrast/readability and corrected role; final axe checks pass |
| Only first 100 examples accessible | Added paging for all 1,000 accepted examples; real import stress fixture passes |
| Network numerical content available only visually | Added readable exact input/activation/score data alongside the visual network |
| Button focus swallowed shortcuts | Combined input-method and game key handling; actual first shortcut after clicking Next scene passes |
| Saves omitted past model/trace evidence | Added validated bounded snapshot/trace history and final completion; reload and tampering tests pass |
| Partial run could count as finished after reload | Completion now requires the full current course and matching scene IDs; targeted browser regression passes |
| Replaying an earlier chapter cleared the lighthouse | Completion remains restored; added explicit game-state regression and final campaign persistence check |
| Revealed imported final geometry could recur after a short search | Extended bounded fresh-course search and refuse a run when no fresh case is found; 440-case test passes |

Normal large dataset/model counters are accepted and checked as safe integers. Saves reject unsupported schemas, malformed examples, duplicate IDs, invalid numerical parameters and inconsistent teaching traces.

## Remaining verification and limitations

- Physical touch hardware, Safari, school-managed devices and a lower-performance device matrix have not been tested.
- A complete screen-reader walkthrough and real 200% browser zoom have not been performed.
- There were no pupil participants, invented quotes, learning-gain claims or classroom timing measurements. The 25–35-minute lesson and first-loop-within-three-minutes goals require playtesting.
- The course uses a compact procedural island environment with modular geometry rather than bespoke art for every chapter. No backend or teacher account system was needed.
- Browser storage is local and can be cleared by device policy; validated JSON export provides a portable copy. Runs restart from chapter checkpoints instead of resuming in the middle of movement.

The classroom pack supplies an adult walkthrough, teacher plan, pupil protocol, blank observation sheet, learning questions and an observations-versus-interpretations results template.
