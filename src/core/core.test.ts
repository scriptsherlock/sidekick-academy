import { describe, expect, it } from 'vitest';
import { ACTIONS, type Example, type SavedGame } from './types';
import { applyGradients, cloneModel, createModel, crossEntropy, forward, gradients, loss, normalise, softmax, train } from './network';
import { benchmarkTrainingExamples, courseFor, geometryKey, INITIAL_SCENES, referenceAction, starterExamples } from './datasets';
import { frameAt, simulate } from './simulation';
import { clearGame, exportGame, importGame, loadGame, saveGame, validateGame } from './persistence';
import 'fake-indexeddb/auto';

describe('genuine neural network', () => {
  it('has 4-to-6-to-3 parameter shapes, deterministic seeds and no initial training', () => {
    const model = createModel(7);
    expect(model).toEqual(createModel(7));
    expect(model).not.toEqual(createModel(8));
    expect(model.w1.map(r => r.length)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(model.w2.map(r => r.length)).toEqual([6, 6, 6]);
    expect(model.b1).toHaveLength(6);
    expect(model.b2).toHaveLength(3);
    expect(model.version).toBe(0);
  });
  it('calculates a hand-checkable zero-weight forward pass and fixed feature ranges', () => {
    const model = createModel();
    model.w1 = model.w1.map(row => row.map(() => 0));
    model.w2 = model.w2.map(row => row.map(() => 0));
    const prediction = forward(model, INITIAL_SCENES[0]);
    expect(prediction.hidden).toEqual([0, 0, 0, 0, 0, 0]);
    expect(prediction.logits).toEqual([0, 0, 0]);
    expect(prediction.scores).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(normalise({ ...INITIAL_SCENES[0], barrier: 1.2, gap: 2.4, clearance: 3, beacon: 1 })).toEqual([1, 1, 1, 1]);
    expect(normalise(INITIAL_SCENES[2]).slice(0, 3)).toEqual([0, 0, 1]);
  });
  it('remains stable with very large logits and reports unclipped cross entropy', () => {
    expect(softmax([1000, 1001, 999]).reduce((a, b) => a + b)).toBeCloseTo(1, 14);
    expect(softmax([-1000, -1000, -1000])).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(crossEntropy([1000, 0, -1000], 2)).toBe(2000);
    expect(crossEntropy([0, 0, 0], 1)).toBeCloseTo(Math.log(3), 14);
  });
  it('matches every analytical weight and bias gradient against finite differences', () => {
    const model = createModel(31);
    const example = { ...starterExamples()[0], scene: { ...INITIAL_SCENES[0], barrier: 0.6, gap: 0.8, clearance: 0.9, beacon: 0.4 } };
    const analytical = gradients(model, example);
    const epsilon = 1e-5;
    let checked = 0;
    for (const name of ['w1', 'w2'] as const) {
      for (let row = 0; row < model[name].length; row++) for (let col = 0; col < model[name][row].length; col++) {
        const plus = cloneModel(model), minus = cloneModel(model);
        plus[name][row][col] += epsilon;
        minus[name][row][col] -= epsilon;
        const numerical = (loss(plus, example) - loss(minus, example)) / (2 * epsilon);
        expect(analytical[name][row][col]).toBeCloseTo(numerical, 7);
        checked++;
      }
    }
    for (const name of ['b1', 'b2'] as const) {
      for (let index = 0; index < model[name].length; index++) {
        const plus = cloneModel(model), minus = cloneModel(model);
        plus[name][index] += epsilon;
        minus[name][index] -= epsilon;
        const numerical = (loss(plus, example) - loss(minus, example)) / (2 * epsilon);
        expect(analytical[name][index]).toBeCloseTo(numerical, 7);
        checked++;
      }
    }
    expect(checked).toBe(51);
  });
  it('does not change weights when examples are collected or when inference/replay runs', () => {
    const model = createModel();
    const before = JSON.stringify(model);
    const examples: Example[] = [];
    examples.push(starterExamples()[0]);
    forward(model, examples[0].scene);
    simulate(examples[0].scene, forward(model, examples[0].scene).action);
    expect(JSON.stringify(model)).toBe(before);
    const result = train(model, examples, { epochs: 10 });
    expect(result.model).not.toEqual(model);
    expect(JSON.stringify(model)).toBe(before);
  });
  it('records a genuine first update, exact snapshot activations and parameter arithmetic', () => {
    const initial = createModel();
    const example = starterExamples()[0];
    const result = train(initial, [example], { epochs: 1 });
    const trace = result.trace;
    expect(trace.beforePrediction).toEqual(forward(trace.before, example.scene));
    expect(trace.afterPrediction).toEqual(forward(trace.after, example.scene));
    expect(trace.gradients).toEqual(gradients(initial, example));
    expect(trace.after).toEqual(applyGradients(trace.before, trace.gradients, trace.learningRate));
    expect(trace.after.w1).toEqual(result.model.w1);
    expect(trace.parameter.after).toBeCloseTo(trace.parameter.before - trace.learningRate * trace.parameter.gradient, 14);
    expect(trace.lossAfter).toBeLessThan(trace.lossBefore);
  });
  it('learns labelled examples across several seeds and bounds work', () => {
    const examples = benchmarkTrainingExamples();
    for (const seed of [1, 7, 31]) {
      const initial = createModel(seed);
      const result = train(initial, examples);
      expect(result.history.at(-1)!.loss).toBeLessThan(result.history[0].loss * 0.1);
      expect(examples.every(e => forward(result.model, e.scene).action === e.action)).toBe(true);
    }
    expect(() => train(createModel(), [])).toThrow();
    expect(train(createModel(), [examples[0]], { epochs: 999 }).steps).toBe(600);
  });
});

describe('physical simulation and data integrity', () => {
  it('executes deterministic fixed-timestep movement independent of rendering', () => {
    const a = simulate(INITIAL_SCENES[0], 'jump');
    expect(a).toEqual(simulate(INITIAL_SCENES[0], 'jump'));
    expect(a.frames).toHaveLength(121);
    expect(a.duration).toBe(2);
    expect(frameAt(a, 0)).toEqual(a.frames[0]);
    expect(frameAt(a, 1)).toEqual(a.frames.at(-1));
    expect(a.frames.some(frame => frame.y > 1)).toBe(true);
  });
  it('uses geometry rather than a hidden action label, allowing multiple safe actions', () => {
    expect(simulate(INITIAL_SCENES[0], 'jump').safe).toBe(true);
    expect(simulate(INITIAL_SCENES[0], 'continue').safe).toBe(false);
    expect(simulate(INITIAL_SCENES[1], 'duck').safe).toBe(true);
    expect(simulate(INITIAL_SCENES[1], 'jump').safe).toBe(false);
    expect(ACTIONS.every(action => simulate(INITIAL_SCENES[2], action).safe)).toBe(true);
    expect(simulate(INITIAL_SCENES[3], 'continue').reason).toContain('rescue bubble');
    expect(simulate(INITIAL_SCENES[3], 'jump').safe).toBe(true);
  });
  it('keeps benchmark training, practice and final evaluation geometries separate', () => {
    const training = new Set(benchmarkTrainingExamples().map(e => geometryKey(e.scene)));
    const practice = new Set([3, 4, 5].flatMap(stage => courseFor(stage).map(geometryKey)));
    const final = courseFor(6).map(geometryKey);
    expect([...practice].every(key => !training.has(key))).toBe(true);
    expect(final.every(key => !training.has(key) && !practice.has(key))).toBe(true);
    const round1 = new Set(courseFor(6, 1).map(geometryKey));
    expect(final.every(key => !round1.has(key))).toBe(true);
    expect(courseFor(6).every(scene => simulate(scene, referenceAction(scene)).safe)).toBe(true);
  });
});

describe('validated portable save format', () => {
  const game = (): SavedGame => ({ schemaVersion: 1, featureVersion: 1, datasetVersion: 3, examples: starterExamples(), model: createModel(), stage: 2, unlocked: 3, round: 0, settings: { muted: false, captions: true, reducedMotion: false, simpleView: false } });
  it('round-trips complete saves and discards unknown properties', () => {
    const original = game();
    expect(importGame(exportGame(original))).toEqual(original);
    expect(validateGame({ ...original, surprise: 'discard' })).toEqual(original);
  });
  it('rejects malformed JSON, unsupported schemas, invalid shape and nonfinite parameters', () => {
    expect(() => importGame('{')).toThrow('JSON');
    expect(() => importGame(' '.repeat(2_000_001))).toThrow('2 MB');
    expect(() => validateGame({ ...game(), schemaVersion: 2 })).toThrow();
    const bad = game(); bad.model.w1[0][0] = NaN;
    expect(() => validateGame(bad)).toThrow('network');
    expect(() => validateGame({ ...game(), stage: 7 })).toThrow('campaign');
    expect(() => validateGame({ ...game(), settings: {} })).toThrow('settings');
    const shape = game(); shape.model.w2 = [];
    expect(() => validateGame(shape)).toThrow('network');
    const duplicate = game(); duplicate.examples.push(duplicate.examples[0]);
    expect(() => validateGame(duplicate)).toThrow('unique');
  });
  it('saves and reloads IndexedDB snapshots and completely clears them on reset', async () => {
    await clearGame();
    expect(await loadGame()).toBeNull();
    const original = game();
    await saveGame(original);
    expect(await loadGame()).toEqual(original);
    original.model.w1[0][0] = 42;
    expect((await loadGame())!.model.w1[0][0]).not.toBe(42);
    await clearGame();
    expect(await loadGame()).toBeNull();
  });
  it('preserves bounded decisions, exact teaching traces and restored lighthouse completion', async () => {
    const original = game();
    const training = train(original.model, original.examples, { epochs: 10 });
    const scene = INITIAL_SCENES[0];
    original.model = training.model;
    original.completed = true;
    original.session = { records: [{ scene, model: original.model, action: forward(original.model, scene).action, mode: 'run' }], training, runModel: original.model };
    const portable = importGame(exportGame(original));
    expect(portable).toEqual(original);
    expect(portable.session!.training!.trace.beforePrediction).toEqual(forward(portable.session!.training!.trace.before, portable.session!.training!.trace.example.scene));
    await saveGame(original);
    expect(await loadGame()).toEqual(original);
    await clearGame();
  });
  it('rejects fabricated update arithmetic, inconsistent recorded actions and oversized histories', () => {
    const original = game();
    original.session = { records: [], training: train(original.model, original.examples, { epochs: 10 }) };
    const badGradient = structuredClone(original);
    badGradient.session!.training!.trace.gradients.w1[0][0] += 0.1;
    expect(() => validateGame(badGradient)).toThrow('trace');
    const badActivation = structuredClone(original);
    badActivation.session!.training!.trace.beforePrediction.hidden[0] += 0.1;
    expect(() => validateGame(badActivation)).toThrow('trace');
    const badStep = structuredClone(original);
    badStep.session!.training!.trace.after.w2[0][0] += 0.1;
    expect(() => validateGame(badStep)).toThrow('trace');
    const badHistory = structuredClone(original);
    badHistory.session!.training!.history[0].epoch = 9;
    expect(() => validateGame(badHistory)).toThrow('history');
    const scene = INITIAL_SCENES[0], model = createModel();
    const action = ACTIONS.find(a => a !== forward(model, scene).action)!;
    expect(() => validateGame({ ...game(), session: { records: [{ scene, model, action, mode: 'run' }] } })).toThrow('snapshot');
    const record = { scene, model, action, mode: 'demo' };
    expect(() => validateGame({ ...game(), session: { records: Array(31).fill(record) } })).toThrow('history');
  });
  it('supports large safe version counters and fresh evaluation rounds while rejecting unsafe integers', () => {
    const original = game(); original.datasetVersion = 1_000_001; original.model.version = 1_000_001; original.round = 1000;
    expect(importGame(exportGame(original))).toEqual(original);
    expect(() => validateGame({ ...original, datasetVersion: Number.MAX_SAFE_INTEGER + 1 })).toThrow();
    expect(() => validateGame({ ...original, completed: 'yes' })).toThrow('lighthouse');
  });
});
