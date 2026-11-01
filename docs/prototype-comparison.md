# Training and rewind console comparison

The build brief authorizes comparing two focused directions and choosing one without waiting for routine decisions. This comparison used the installed `prototype` skill's isolated harness and exact picker chrome. The brief's instruction to choose and implement takes precedence over the skill's default pause for a choice. After both variants were exercised and Notebook selected, the temporary harness was removed as the skill requires. Screenshots remain as [Notebook](prototype-notebook.png) and [Mission control](prototype-mission-control.png).

| Direction | Interaction axis | Strength | Cost |
| --- | --- | --- | --- |
| Notebook | Examples-first persistent workspace | Keeps labelled examples, sensor measurements and training close together; supports repeated edits without losing context. | More information visible at once. |
| Mission control | Decision-first sequential timeline | Makes one crossing's sensing, prediction and investigation especially easy to follow. | Repeated dataset editing sits away from the main flow; the timeline consumes horizontal space. |

Selected: **Notebook**. The primary task is collecting, correcting and retraining examples, and the campaign repeatedly returns to those examples. Its persistent list makes the separation between examples and changing weights easier to see. Dedicated network, update and replay tabs keep the main game view clear.

Both development variants started from seeded untrained weights and four explicitly identified starter examples. Train performed the same real core backpropagation as the game (synchronously for this small development-only comparison); Run called the deterministic physical simulator; Rewind preserved the exact original model, scores and physical result even after subsequent training.

The variants had distinct layouts, real training, selection, run and rewind controls. Picker keys were 1/2, left/right and R; selection persisted in the URL. QA exercised training, running, rewinding and picker controls in Chromium before cleanup. This is an implementation comparison, not evidence of pupil preference or learning outcomes.
