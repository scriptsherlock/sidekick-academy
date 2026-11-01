# Model, dataset and simulation

The network is supervised imitation learning: labels are demonstrated actions. A score is not a probability that a movement is physically safe. The simulator, not a hidden reference answer, determines the outcome.

## Features (schema version 1)

| Input | Physical range | Normalised input | Absent hazard |
| --- | --- | --- | --- |
| Ground barrier height | 0–1.2 world units | height / 1.2 | 0 |
| Gap width | 0–2.4 world units | width / 2.4 | 0 |
| Overhead clearance | 0–3 world units | clearance / 3 | 3 (no overhead collider) |
| Decorative beacon brightness | 0–1 | brightness | 0 is a valid dark beacon |

Normalised values are clamped to [0, 1]. Scene identifiers, labels, split names and outcomes do not enter inference. A real arch has clearance below 3. Changing beacon brightness leaves physical geometry unchanged.

## Network and genuine update

The fully connected network has 4 inputs, 6 tanh hidden units and 3 output logits. Softmax uses maximum subtraction; cross-entropy uses a stable log-sum-exp calculation. Parameters total 51: 24 first-layer weights, 6 hidden biases, 18 second-layer weights and 3 output biases.

Initialisation uses a seeded pseudo-random generator and Xavier uniform weights. The initial model is untrained, rather than a pre-trained model disguised by an empty progress display. Training starts from a clone and returns a new version. Collecting examples and running inference do not mutate a model.

Default training uses 240 epochs and learning rate 0.08; the bounded implementation allows at most 600 epochs and rates between 0.001 and 0.5. Examples are shuffled deterministically between epochs. Actual development results are recorded separately; these defaults are implementation settings, not a claim about pupil learning.

The update inspector retains the actual first SGD step: the example, full before/after model parameters, every analytical gradient, model predictions and loss before/after, the learning rate and a selected parameter. Its arithmetic is `after = before − learningRate × gradient`. It is not an illustrative animation with invented values. Hidden units are numbered because no semantic interpretation has been established for them.

## Data boundaries

Scenes have explicit training, practice or final provenance. Example provenance distinguishes player, starter and revealed examples. Underlying geometry must differ across independent splits; changing an ID or decorative beacon alone does not make a scene fresh. A revealed case adopted as a demonstration is training/practice data from then on. Advance the evaluation round to obtain new geometry rather than reusing a revealed final case as evidence of generalisation. Later rounds use seeded, substantive dimension changes (up to approximately 0.2 world units in barriers, 0.325 in gaps and 0.12 in clearance); a new random seed alone is not a guarantee against geometric duplication, so revealed-case exclusions must also be respected.

Each save declares schema and feature version 1. A dataset version changes when examples change. Worker requests and responses include job and dataset versions; the UI must reject outdated responses. Autonomous decisions keep their original model snapshot for faithful inspection even after later retraining.

## Deterministic physical outcome

The simulator advances at a fixed 1/60-second timestep, independent of React and rendering. Pip moves from x = −2.8 to 2.8 at speed 2.8. Jump starts at x = −1.9 with vertical velocity 5.8 and gravity 8. Pip's standing/ducking heights are 1.2/0.55 and its horizontal half-width is 0.22. Physical barrier, ground-gap and overhead collisions determine safety. A safe action need not be the reference action, so reference-action accuracy and safe-crossing rate are separate metrics.

Rendered movement should use recorded simulation frames rather than independently animating a different jump arc. Pause stops playback, not the underlying recorded result. Replay is deterministic for a given scene/action and does not train the model.

## Persistence and portability

IndexedDB holds local examples, model snapshots and progress. JSON import is versioned and validated before replacing state. Export provides an explicit backup; clearing browser data removes local persistence. No remote account, service or backend is required for training, inference or replay once the game assets have loaded.

The optional saved session retains up to 30 recorded decisions, their exact scene/action/model snapshots, the frozen run model, and the full latest training result. Prediction values and deterministic simulation frames are reconstructed from those saved snapshots when restoring a decision. The training result preserves measured loss history, update count, and the actual first-step trace. Import validation recomputes the trace's forward activations, gradients, loss and SGD arithmetic; inconsistent educational values are rejected. Lighthouse completion is saved explicitly. Older version-1 saves without session history remain readable.

Dataset and model version counters accept safe non-negative JavaScript integers. Evaluation rounds are bounded at 1,000,000. The Across the Stream course includes a combined gap and raised beam: the simulator checks both physical hazards in the same crossing, and jumping can clear both.

## Verification

Core tests check forward dimensions, stable numerical calculations, every analytical gradient against finite differences, update arithmetic, model non-mutation, physical collision/replay determinism and schema validation. The benchmark runs several initialisation seeds and reports reference-action accuracy and safe crossings. Refer to the validation report and actual command output for completed checks; tests that exist but were not executed are not evidence of a pass.
