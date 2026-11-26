# Sidekick Academy: Pip and the Lantern Isles

A browser adventure about how neural networks learn, for curious minds aged 8–11. Coach Pip across floating garden paths, train a genuine small network, inspect its actual decisions, and relight the lighthouse.

Play: [Sidekick Academy](https://scriptsherlock.github.io/sidekick-academy/). Source: [scriptsherlock/sidekick-academy](https://github.com/scriptsherlock/sidekick-academy).

Pushes to `main` run unit tests, build the game and deploy `dist` to GitHub Pages through `.github/workflows/pages.yml`. Repository Pages settings use **GitHub Actions**. The relative Vite base keeps assets and the training worker inside the repository URL. See the [release playtest](docs/release-playtest.md) for the latest fixes and verification.

## Run locally

Use Node.js 22.12+ or 24 LTS. From this repository:

```powershell
npm ci
npm run dev
```

Open the Local URL printed by Vite, normally http://127.0.0.1:5173/. There is no backend, login or API key. Game logic, training, inference, audio and saves run in the browser. Fonts ship locally. A production build is also available:

```powershell
npm run build
npm run preview
```

Do not open index.html directly from disk: the module training worker needs the local HTTP server.

## How to play

1. Choose **Jump**, **Duck** or **Continue**, watch the physical crossing, then **Keep example**. Try each action on a suitable scene.
2. **Train Pip** makes Pip practise straight away: real backpropagation in a Web Worker. The notebook opens on **What changed**, which shows each example with Pip's choice before and after practice. Collecting examples alone does not change weights.
3. **Pip's brain** in the notebook shows the real network in plain words. Sliders change the path so you can watch Pip decide live. Exact numbers and the maths of one update sit behind "For grown-ups".
4. **Run Pip** freezes a snapshot for the whole course. Replaying does not teach the model.
5. **Rewind** a decision to see what Pip noticed, how sure it was, what it chose and what happened. Improve examples and retrain.
6. Advance through seven chapters. Investigate beacon brightness in Muddle Meadow. The final delivery generates fresh geometry and locks out training for that attempt.

Controls: ↑ or J = Jump; ↓ or D = Duck; → or C = Continue; Space pauses. Buttons work with keyboard focus and touch. Settings include sound, captions, reduced motion, and a playable simpler view. A simpler view also appears automatically when WebGL is unavailable. Chapters are checkpoints; interrupted runs restart rather than resuming mid-movement.

Examples, versioned current models, campaign progress, the last run’s exact model snapshots, the most recent genuine training update and lighthouse completion save to IndexedDB. Export progress in Settings for a portable validated JSON backup; browser storage can be cleared by browser/device policy.

## What is actually learning?

The pure TypeScript network is **4 → 6 → 3**, with tanh hidden activations and softmax model scores. Inputs are barrier height, gap width, overhead clearance and decorative beacon brightness. Cross-entropy gradients update weights and biases through bounded seeded SGD (240 epochs, learning rate 0.08). Labels, scene IDs and future outcomes are never inference inputs. This is supervised imitation learning.

A fixed 1/60-second simulator checks body-versus-world geometry. Safety and reference-action accuracy are measured separately. More than one action can be safe. Small example sets can fit their demonstrations and still fail on unfamiliar geometry. No story failure is forced.

## Validation

```powershell
npm test
npm run benchmark
npx playwright install chromium
npm run test:e2e
```

Playwright can use an existing Chromium executable via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. For example in PowerShell: `$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:\path\to\chrome.exe'`. Otherwise it uses the installed Playwright browser. See [the validation report](docs/validation-report.md) for executed results, hardware and honest limits. The benchmark emits measured JSON to stdout; [recorded results](docs/benchmark-results.json) include per-seed/action accuracy and physical safe crossings.

## Source map

- `src/core/`: network mathematics, physical simulation, datasets, validation, versioned IndexedDB and benchmarks.
- `src/workers/`: isolated training worker and job/version messages.
- `src/useGame.ts`: typed game reducer, worker lifecycle, locked runs and persistence.
- `src/scene/`: procedural Three.js/R3F world, named Pip animation states and shared-physics SVG fallback.
- `src/Notebook.tsx`: labelled example editing, network inspector, real-update comparison and recorded replay.
- `tests/e2e/`: browser gameplay, accessibility, responsive stress cases and campaign tests.

## Teaching and design materials

- [Research, learning map, first-three-minute flow and architecture](docs/research-and-design.md)
- [Network, feature ranges and data integrity](docs/model-and-data.md)
- [30-minute teacher guide](docs/teacher-guide.md)
- [Adult walkthrough](docs/adult-walkthrough.md)
- [Pupil-playtest protocol](docs/pupil-playtest-protocol.md)
- [Blank observation sheet](docs/observation-sheet.md)
- [Five learning questions](docs/learning-questions.md)
- [Results template: observations and interpretations](docs/playtest-results-template.md)
- [Console comparison and decision](docs/prototype-comparison.md)
- [UI and animation review](docs/ui-motion-review.md)
- [Asset licences](docs/assets-and-licences.md)

Two isolated, working console prototypes were built and exercised in Chromium before the examples-first Notebook was selected and integrated. The temporary picker was removed after promotion. Screenshots and the decision are retained in [the comparison](docs/prototype-comparison.md).

No pupil study or school-device performance claim has been made. The planned 25–35-minute lesson duration requires classroom playtesting. Real touch hardware, Safari and a full screen-reader walkthrough remain verification limits.
