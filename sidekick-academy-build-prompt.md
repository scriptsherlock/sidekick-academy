Build **Sidekick Academy: Pip and the Lantern Isles**, a polished browser game that teaches children how neural networks learn.

Act as the implementation lead. Use researcher, game-design, ML-engineering and QA subagents for bounded tasks if available. Own integration and carry the work through to a playable, tested implementation. Make reasonable reversible decisions and continue without waiting for approval of routine choices.

If `sidekick-academy-build-prompt.md` is present, read it as the detailed specification. This prompt is sufficient to begin if that file is absent.

## 1. Start with the repository and installed skills

Inspect the project, README, AGENTS.md, package configuration and existing conventions before editing. Preserve unrelated work.

I have Emil Kowalski’s design skills installed. Find and read the actual relevant SKILL.md files.

Use them deliberately:

- **emil-design-eng:** establish interface quality, controls, typography, spacing and interaction feedback.
- **prototype:** compare two focused approaches to the training panel and rewind inspector, then choose and implement one.
- **animate:** implement purposeful interface motion.
- **review-animations:** review motion after the first complete gameplay loop.
- **animation-performance:** profile and address dropped frames.
- **break-ui:** test difficult states and layouts, if installed.

Apply these skills while preserving the playful children’s adventure direction. Keep controls large, text readable and feedback immediate.

Use other relevant research, browser, testing or asset skills that actually exist in this environment. Report unavailable capabilities briefly and continue with a practical alternative. Do not invent skills or claim to have used tools you did not use.

## 2. Product and learning goals

Primary audience: UK Years 4–6, approximately ages 8–11. Include optional mathematical detail for older pupils.

Target a 25–35 minute classroom experience, with the first demonstration–training–replay loop reachable within approximately three minutes.

The learning goals are:

1. A network receives numerical inputs and produces outputs.
2. Connections have adjustable weights.
3. Training uses examples and their correct labels to calculate error and update parameters.
4. Replaying a situation without training does not update the model.
5. Success on training examples does not guarantee success on new situations.

Teach these through gameplay, inspection and experimentation.

## 3. Story and art direction

A storm has extinguished the lighthouse connecting the Lantern Isles.

The player becomes the coach of **Pip**, a small courier robot with a functioning body and an untrained action-selection network. Together, they carry lantern sparks across garden paths, workshop walkways and broken bridges to relight the lighthouse.

Pip has:
- A rounded mint-green body.
- A cream faceplate and expressive dark eyes.
- Stubby feet, a flexible antenna and a small delivery satchel.
- Curious, persistent body language.

**Mara**, the Academy mechanic, provides short authored captions. Use no more than one instruction at a time.

Opening lines:
- “Pip’s ready to move. It needs examples of what to do.”
- “Show Pip. Then let it practise.”
- “Examples collected. Train Pip to change its connections.”

After a mistake:
- “Let’s rewind. What clues went in? What action came out?”

Failures are gentle: Pip bumps, wobbles or returns in a rescue bubble. Avoid punitive resets.

Use an original cozy low-poly visual style: rounded geometry, grass platforms, cream stone, warm lanterns and restrained effects. Make Pip expressive before adding elaborate scenery.

## 4. Actual game format

Build a **2.5D adventure using actual 3D geometry**.

Use a fixed camera and a constrained course. The player should concentrate on teaching Pip rather than controlling a camera.

The game must include:
- Animated 3D Pip.
- Modular platforms, ground barriers, gaps and low arches.
- Lighting, shadows and visible depth.
- Checkpoints, pause and replay.
- An island map and visible lantern-restoration progression.
- Accessible HTML controls over or alongside the playfield.

The course should occupy most of the screen. Open the neural-network inspector during training or investigation.

## 5. Core gameplay

Three actions:
- **Jump**
- **Duck**
- **Continue**

In demonstration mode, pause at a clear decision point. The player chooses an action, sees it execute and keeps or corrects that labelled example.

Provide buttons, keyboard shortcuts and touch controls.

In autonomous mode, the trained network selects the action at the same decision point. The simulation executes it.

Core loop:

**Demonstrate → Train → Run → Rewind → Inspect → Improve examples → Retrain → Test something new.**

Examples must not change the model until training occurs. Lock a model snapshot for each autonomous run.

The physical simulator determines success from the executed movement and geometry. Do not make success a direct comparison between the predicted action and a hidden answer.

Track reference-action accuracy and safe crossings separately: more than one action may occasionally be safe.

## 6. Campaign stages

Implement a small complete campaign:

1. **Wake Pip:** meet the companion and learn the controls.
2. **Show the Way:** collect examples of all three actions.
3. **Spark Practice:** train, inspect one genuine update and replay a known course.
4. **Across the Stream:** try unfamiliar obstacle sizes and combinations.
5. **Workshop Rewind:** investigate a real mistake, change examples and retrain.
6. **Muddle Meadow:** change distracting beacon appearances and examine whether they affect predictions.
7. **Lighthouse Delivery:** freeze the model and attempt a fresh final course.

Each stage should introduce one learning idea. Reward discoveries and successful investigations, alongside course completion.

Do not fabricate a mistake for a teaching moment. If the model handles a challenge correctly, acknowledge that and explain the observed result.

## 7. Genuine neural network

Implement a small **4 → 6 → 3** fully connected network:

Inputs:
1. Ground barrier height.
2. Gap width.
3. Overhead clearance.
4. Decorative beacon brightness.

The fourth input creates an opportunity to investigate distracting correlations.

Use documented fixed normalisation ranges. Define how absent hazards are represented. Do not feed scene IDs, correct actions, future outcomes or other answer-revealing information into inference.

Hidden activation: **tanh**.

Outputs: **Jump, Duck, Continue**, using softmax scores.

Training: cross-entropy loss and genuine backpropagation with seeded initialisation and a bounded SGD training loop. Calibrate the learning rate and training budget using measured development results.

Prefer a pure TypeScript implementation in a dedicated Web Worker because this network is small and its calculations must be inspectable. Verify the custom mathematics rigorously.

Expose:
- Inputs.
- Hidden activations.
- Output scores.
- Weights and biases.
- Loss.
- Actual gradients and before/after parameter values for a selected training step.

Call output bars “model scores”, not guaranteed probabilities of safety.

This is supervised imitation learning. Do not describe it as reinforcement learning.

## 8. Make the network visible and accurate

The inspector must connect a recorded game decision to the exact model snapshot used.

Show:
1. Sensor measurements entering the network.
2. Activity through the hidden layer.
3. Three action scores.
4. The selected action.
5. Its physical consequence.

During training, allow the learner to inspect one real update and compare the same scene before and after training.

Edge width represents weight magnitude. Show sign separately with a clear legend. Node activity represents activation.

Do not give hidden units invented meanings such as “bravery neuron”.

Normal autonomous gameplay should run immediately. Slow explanatory animations belong in inspection mode.

## 9. Animation and game feel

Implement named states for:
- Idle, blink and head tilt.
- Walk.
- Jump.
- Duck.
- Scan.
- Bump and recovery.
- Celebration.

Jump and duck poses must agree with the simulation and collision state.

Use purposeful interface transitions for:
- Opening the training console.
- Selecting an example.
- Revealing prediction scores.
- Comparing an actual training update.
- Rewinding a decision.
- Unlocking a mission.
- Relighting the lighthouse.

Keep animations interruptible where appropriate. Include mute, captions and reduced-motion controls.

Educational animations must use actual recorded values. Do not simulate learning with decorative sparks or invented progress.

## 10. Technology

Default stack:
- **React + TypeScript + Vite**
- **Three.js + React Three Fiber**
- Selected **Drei** helpers
- A typed reducer or **Zustand**
- Pure TypeScript neural network in a **Web Worker**
- **IndexedDB** for examples, model snapshots and progress
- Validated JSON import/export
- **Vitest**, **Testing Library**, **Playwright** and accessibility checks

Verify current compatible dependency versions and commit a lockfile.

Use procedural geometry for the initial character and environment. Imported assets must have recorded licences.

Keep simulation independent of React, rendering and ML. Use a fixed simulation timestep so frame rate does not determine outcomes.

Provide a playable simpler view when suitable 3D support is unavailable.

The core game should run locally in the browser. Add a backend only for a concrete need such as teacher-managed cloud saves. Network failure must not interrupt local training, inference or replay.

## 11. Data integrity

Maintain separate:
- Training demonstrations.
- Development/practice scenes.
- Final evaluation scenes.

Split by underlying geometry or meaningful scenario combinations. Renaming an identical example does not make it unseen.

When a revealed example is used for retraining, treat it as practice/training data. Use fresh cases for the next independent evaluation.

Version datasets, feature schemas and model snapshots. Reject stale worker responses after reset or dataset changes.

Any starter examples must be visible and identified. Begin with genuinely untrained weights.

## 12. Build sequence

Complete these milestones in order:

**A. Research and design**
Briefly inspect relevant existing tools and official technical documentation. Record the learning-objective map, first-three-minute flow, screen decisions and architecture.

**B. Playable core**
One 3D room, Pip, three actions, deterministic simulation, labelled demonstrations, real training and autonomous replay.

**C. Teaching loop**
Rewind, faithful network inspection, actual update animation, example editing, retraining, fresh-case testing and persistence.

**D. Campaign and polish**
Story progression, modular island courses, animations, audio, settings and finale.

**E. Validation**
Mathematics tests, model benchmarks, browser checks, accessibility review and playtesting materials.

Do not stop at a plan or decorative prototype. Continue implementing and testing through a playable result.

## 13. Evaluation

Test:
- Forward calculations and parameter shapes.
- All analytical gradients against finite differences.
- Stable loss and softmax calculations.
- Training/inference separation.
- Training/test data separation.
- Inspector values against actual model snapshots.
- Deterministic simulation and replay.
- Save/reload, reset and import/export.
- Cancelled and stale training jobs.
- Complete browser gameplay flows.

Benchmark several initialisation seeds and report actual training and fresh-case results, including per-action performance and safe-crossing rate.

Inspect the rendered game. Measure performance on named hardware where available.

Check keyboard operation, touch controls, focus, readable contrast, reduced motion and text alternatives. Report checks that could not be performed.

## 14. Classroom playtesting pack

Produce:
- A 30-minute teacher guide.
- An adult walkthrough script.
- A small pupil-playtest protocol.
- A blank observation sheet.
- Five short learning questions.
- A results template separating observations from interpretations.

Observe whether pupils can:
- Collect examples.
- Find Train.
- Run Pip independently.
- Investigate a mistake.
- Retrain.
- Explain why a fresh test matters.

Ask what changes during training and whether replay alone teaches the model.

Do not invent participants, quotes, learning gains or device measurements.

## 15. Completion and handoff

Deliver:
- Working source.
- A runnable browser preview where supported.
- README and exact setup commands.
- Research/design notes.
- Model and dataset documentation.
- Teacher/playtest guides.
- Actual validation results and remaining limitations.

Build the game now. Keep progress updates concise and make the first complete training-and-gameplay loop the highest priority.