# UI and motion review

Review uses the installed `break-ui` and `review-animations` guidance. The build brief explicitly authorises fixing routine issues, so findings were sent directly to the implementation lead for correction. This document records evidence, not an assertion that every browser/device condition has been checked.

## Surface and schema

| Field | Source | Limit / states | Stress value |
| --- | --- | --- | --- |
| Scene title/ID | Validated imported `Scene` | 1–200 characters | Long plausible title; Vietnamese/CJK text; literal markup |
| Demonstration list | `SavedGame.examples` | 0–1,000, unique IDs | Empty, one and 1,000 examples |
| Feature measurements | `Scene` | Barrier 0–1.2, gap 0–2.4, clearance 0.55–3, beacon 0–1 | Boundaries tested in core validation; real scenarios in browser |
| Model version | `SavedGame.model.version` | Non-negative bounded integer | Maximum accepted version counter |
| Dataset version | `SavedGame.datasetVersion` | Non-negative bounded integer | Maximum accepted version counter |
| Action label | `Example.action` | Jump, Duck, Continue | All three via buttons and keyboard |
| Save/import feedback | Parser/validation errors | Authored error copy | Invalid JSON, retention of existing progress |
| Progress | Stage/unlocked/round | Seven chapters, bounded rounds | Fresh state and completed lighthouse course |
| Model scores / update numbers | Actual model trace | Finite values; rounded display | Low/high scores, genuine before/after parameter values |

Fixtures live in `tests/e2e/fixtures.ts` and enter through the actual JSON import control. An explicit development-only `/?stress=1` surface also provides Demo data / Worst case / Empty / One controls through the validated import boundary; close the notebook to switch fixture. It is excluded from production. They are test data and do not ship as hidden teaching examples. No random nonsense strings or invented participants were used.

## Findings and proposed corrections

| Before | After | Why |
| --- | --- | --- |
| Course objects recreated on every React render in `src/useGame.ts` | Memoise course and beacon-adjusted scene | Prevents pause/settings/performance updates restarting physical playback |
| `aria-label` on generic `.lantern-dots` div in `src/App.tsx` | Give the visual an appropriate role or hide duplicate decoration | Actual axe run flagged a serious prohibited-ARIA error |
| Pale small secondary text in `src/styles.css` | Darker text meeting 4.5:1 against its actual background | Actual axe run flagged serious contrast failures across initial controls and copy |
| Only first 100 of up to 1,000 examples available in `src/Notebook.tsx` | Paginate so every accepted example can be inspected, edited and removed | Bounded rendering is useful; inaccessible remaining data is not |
| Network role-image gives only a generic description | Add text-accessible actual activations, inputs and scores | Screen readers need the same numerical evidence as the visual network |
| Tabs expose tab roles but no arrow-key navigation | Add roving focus and left/right arrow behaviour | Keyboard users expect the standard tab interaction |
| Global shortcut handler ignores focused buttons in `src/App.tsx` | Permit J/D/C on buttons; preserve native Space activation | A button keeps focus after clicking, so otherwise shortcuts unexpectedly stop |
| `html { scroll-behavior: smooth }` | Instant keyboard/skip-link navigation | Repeated keyboard navigation should not acquire unnecessary movement |
| Modal enters with movement for every activation | Use immediate keyboard opening and a short pointer-triggered entrance | Apply motion according to input method and frequency |
| Maximal accepted counters can overflow after a valid update | Retain valid increment headroom or handle boundary explicitly | An accepted imported state should not silently stop saving after normal use |

The initial source review found justified character motion, geometry-derived poses, a 200ms transform-only score transition, 120ms button press feedback, gated hover styles, a 200ms modal entrance and explicit reduced-motion settings/media query. These are source observations; they do not establish real-device smoothness.

## Executed browser evidence

All 11 final browser tests pass, including the full seven-chapter campaign, genuine mistake correction, worker cancellation, pause/resume physical position, first shortcut after pointer use, notebook arrow-key navigation, empty/one/1,000-example states, import/export/reset, 320px action targets and saved progress. Axe checks on the initial screen, notebook and settings report zero serious or critical issues. The earlier ARIA and contrast failures were corrected and rerun successfully.

Desktop, mobile and notebook captures were visually inspected. The measured 180-frame desktop sample has median 8.3 ms and p95 8.5 ms intervals with no interval over 25 ms; exact environment and method are in render-performance.json. This does not establish physical touch-device performance.

| Motion | Driver / properties | Purpose | Evidence |
| --- | --- | --- | --- |
| Pip movement, jump, duck and rescue | Three.js refs using fixed-step simulator frames | Actual game action and physical feedback | Deterministic simulation, browser pause/resume and component sequence tests pass |
| Idle blink/head tilt and celebration | Named Three.js pose states | Companion expression; rare reward | Source inspected; reduced motion removes decorative bob/wobble |
| Button press | CSS transform 120 ms | Immediate input feedback | Source inspected; hover is pointer-gated |
| Notebook opening | CSS opacity/transform 200 ms | Entry feedback | Immediate for keyboard input, reduced-motion override applied |
| Real update comparison | CSS transform 200 ms on actual score bars | Compare recorded model outputs | Uses trace before/after predictions, no decorative learning values |
| Rewind | Instant selection plus optional shared-physics replay | Investigate an exact recorded action | Snapshot/activation tests and real browser investigation pass |

## Verdict

**Pass for the tested desktop and emulated mobile scope.** Initial blocking findings were corrected and the final suite passed. Physical touch devices, a full screen-reader walkthrough, actual browser zoom and classroom learning outcomes still need the separately documented checks. No participant or unmeasured device result is claimed.
