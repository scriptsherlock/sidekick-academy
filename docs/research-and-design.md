# Research and design

## Product decisions

Pip and the Lantern Isles is a local classroom adventure for UK Years 4–6. The player coaches a robot to choose Jump, Duck or Continue. The fixed camera leaves attention on examples, training and evidence. Mistakes are safe opportunities to inspect a decision.

The campaign is designed for 25–35 minutes; this is a design target, not an observed pupil completion time. No pupil research or learning-gain study has been conducted for this implementation.

| Learning objective | Player action | Evidence to discuss |
| --- | --- | --- |
| A network maps numerical inputs to outputs | Inspect barrier, gap, clearance and beacon measurements | Four input values, six hidden activations and three model scores |
| Connections have adjustable weights | Inspect one actual training update | Recorded gradient and parameter values before and after the update |
| Training uses labelled examples and error | Demonstrate actions, then explicitly press Train | Example labels, measured loss and a changed model version |
| Replay does not train | Replay the same frozen model | The same snapshot and parameters are retained |
| Training success does not guarantee generalisation | Attempt fresh geometry | Reference-action accuracy and physical safe-crossing rate are reported separately |

## First three minutes

1. **0:00–0:30:** Meet Pip and Mara; identify the three controls. Read one short instruction.
2. **0:30–1:30:** Demonstrate each action at a paused decision point. Keep or correct labels before training. The model remains untrained.
3. **1:30–2:15:** Find Train. Inspect model scores and one genuine parameter update; explain that connections changed.
4. **2:15–3:00:** Run the familiar course with the trained model. Rewind a recorded decision and connect its measurements, model scores and physical outcome.

These timings are intended flow budgets. They require classroom playtesting.

## Interface

The world occupies most of the screen. Primary controls use readable HTML with large targets and keyboard equivalents. A compact campaign map shows seven milestones and lantern restoration. The training and rewind console opens when the player needs evidence rather than covering normal gameplay permanently.

The focused prototype comparison is between a side console, which keeps the course visible during investigation, and a wider notebook, which makes before/after values easier to compare. The implementation lead selects the final direction after checking the rendered alternatives, as explicitly authorised in the brief. Record the selection and tradeoff in the validation notes.

Motion has a purpose: robot poses communicate the simulated action; opening the console explains a change of context; rewind returns to a recorded decision; relighting marks progress. UI feedback must not delay actions. Reduced motion removes decorative movement while preserving the information conveyed by state changes.

## Architecture boundaries

- React owns accessible controls, campaign state and inspection views.
- React Three Fiber/Three.js renders procedural geometry; rendering does not decide whether an action is safe.
- A deterministic simulation owns movement and geometry-based collision outcomes with a fixed timestep.
- A pure TypeScript neural network owns numerical inference, loss and gradients.
- A dedicated worker performs bounded training. Dataset/job versions prevent old results being applied after reset or edits.
- Every autonomous run retains a frozen model snapshot. Inspection uses that snapshot, never whichever model happens to be current later.
- IndexedDB stores local progress, labelled examples and snapshots. Validated JSON provides explicit transfer and backup.

## Official technical sources

Checked 31 October 2026. Exact installed patch versions are recorded in the package lock rather than guessed from documentation examples.

- [React Three Fiber introduction](https://r3f.docs.pmnd.rs/getting-started/introduction): Fiber 9 pairs with React 19. The documentation marks Fiber 10 as alpha, so the stable 9/19 pairing is the appropriate default for this build.
- [Vite worker support](https://vite.dev/guide/features#web-workers): use `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })` with the URL constructor directly inside Worker and static options so Vite can bundle it.
- [MDN: Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers): workers communicate through messages and operate independently of the UI thread. This supports keeping training separate from rendering.
- [MDN: IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API): IndexedDB stores structured browser data asynchronously. Local storage is not a substitute for an explicit export that can survive clearing browser data.
- [React Three Fiber: scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance): reuse resources and keep draw calls under control. Avoid React state updates on every rendered frame.

Only official maintainers' documentation informed the technical decisions above. Procedural game artwork does not require downloaded model or texture licences; dependency licences remain those of their respective packages.

## Rendered console comparison and selection

Both isolated variants were exercised in Chromium: actual Train Pip, Run this crossing and Rewind & inspect worked; picker switching and R reset also worked. Screenshots are retained as `prototype-notebook.png` and `prototype-mission-control.png`.

| Variant | Axis | Strength | Cost |
| --- | --- | --- | --- |
| Notebook | Examples-first, selected record and detail pane | Keeps demonstrated labels and the inspected scene together; supports repeated correction/retraining | More vertical detail and a separate replay section |
| Mission control | Decision-first, three-stage horizontal timeline | Makes the input → action → learning sequence explicit in one view | Three competing columns at desktop width and more scrolling when stacked on phones |

**Selected:** Notebook. The campaign repeatedly returns to examples and corrections, and the intended audience benefits from one current instruction rather than three simultaneous steps. The production notebook uses tabs to keep each investigation focused while the world remains the primary surface during play. This is an implementation choice authorised by the brief, not a claim that children preferred one variant in research.
