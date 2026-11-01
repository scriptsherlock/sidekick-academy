# 30-minute teacher guide

**Audience:** UK Years 4–6, approximately ages 8–11. Pair pupils as coach and investigator, swapping halfway. The optional numbers view suits older pupils or extension work.

**Aim:** pupils explain that labelled examples and training change a neural network's connections, while replay alone does not; they use a fresh test to check whether learning transfers.

**Preparation:** run the setup commands in the README, open the game, check sound and keyboard access, and decide whether to use the simpler view or reduced motion. Keep the game running locally. A pupil does not need an account or a name. Export a save if progress must be kept beyond the current browser. Try the teacher walkthrough before class.

| Time | Activity | Teacher prompt |
| --- | --- | --- |
| 0–3 min | Meet Pip; demonstrate Jump, Duck and Continue; train; replay | “What did you show Pip? What did Train change?” |
| 3–7 min | Inspect measurements and action scores | “Which numbers went in? Which action came out?” |
| 7–12 min | Gather or correct examples; train again | “Is collecting an example the same as training?” |
| 12–17 min | Try unfamiliar obstacles; rewind a real decision | “What actually happened? What evidence can you point to?” |
| 17–22 min | Change beacon appearance; compare predictions | “The path is the same. Did the scores change?” |
| 22–27 min | Freeze the model and try the lighthouse course | “Why should this course be fresh?” |
| 27–30 min | Pair explanation and five-question exit check | “Would replaying the same course teach Pip anything new?” |

Use one prompt at a time. Let pupils finish an action before adding an explanation. A bump is not a punishment: rewind, examine the recorded evidence, improve examples and retrain. If the network succeeds, acknowledge that result; do not imply that a mistake occurred.

## Vocabulary and accurate language

- **Input:** a measured number about the scene.
- **Label:** the action the coach demonstrates for an example.
- **Weight:** a connection's adjustable numerical value.
- **Training:** using labelled examples and error to update numerical parameters.
- **Model score:** the network's relative score for an action. A high score is not a guarantee of safety.
- **Fresh test:** a situation kept out of training and practice so it can check transfer.

This is supervised imitation learning. Pip copies demonstrated choices; it does not learn by receiving points for actions. Hidden units are numbered, not assigned invented meanings. Safe crossing and agreement with a reference label answer different questions: more than one action can sometimes be safe.

## Accessible participation

Allow pupils to use buttons, keyboard shortcuts or touch. Read captions aloud if helpful. Enable reduced motion or the simpler view as required, and keep captions available when muted. The HTML sensor/outcome text is the explanation; recognising a 3D object by sight must not be required. Give one pupil the controls and another the job of reading evidence, then swap.

## Extension

Inspect a real update: `new parameter = old parameter − learning rate × gradient`. Ask how the same scene's scores compare before and after training. Explain that hidden activations can be negative and are not action probabilities.

## Evidence and limits

Use the blank observation sheet and exit questions in the playtesting pack. Record what pupils do and say separately from your interpretation. This guide is a proposed lesson, not evidence that the game improves learning. Never enter identifiable pupil data in shared results.
