import { ACTIONS, type Example, type Model, type Parameters, type Prediction, type Scene, type TrainResult } from './types';

export const FEATURE_VERSION = 1;
export const NORMALISATION = { barrier: [0, 1.2], gap: [0, 2.4], clearance: [0, 3], beacon: [0, 1] } as const;
const clamp = (n: number, max: number) => Math.min(1, Math.max(0, n / max));
export const normalise = (scene: Scene): number[] => [clamp(scene.barrier, 1.2), clamp(scene.gap, 2.4), clamp(scene.clearance, 3), clamp(scene.beacon, 1)];

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function createModel(seed = 7): Model {
  const random = seededRandom(seed);
  const weights = (rows: number, cols: number) => Array.from({ length: rows }, () => Array.from({ length: cols }, () => (random() * 2 - 1) * Math.sqrt(6 / (rows + cols))));
  return { id: `pip-${seed}-v0`, seed, version: 0, featureVersion: 1, w1: weights(6, 4), b1: Array(6).fill(0), w2: weights(3, 6), b2: Array(3).fill(0) };
}
export function cloneModel(model: Model): Model {
  return { ...model, w1: model.w1.map(row => [...row]), b1: [...model.b1], w2: model.w2.map(row => [...row]), b2: [...model.b2] };
}
export function softmax(logits: number[]): number[] {
  const maximum = Math.max(...logits);
  const exp = logits.map(value => Math.exp(value - maximum));
  const total = exp.reduce((a, b) => a + b, 0);
  return exp.map(value => value / total);
}
export function forward(model: Model, scene: Scene): Prediction {
  const inputs = normalise(scene);
  const hidden = model.w1.map((row, j) => Math.tanh(row.reduce((sum, w, i) => sum + w * inputs[i], model.b1[j])));
  const logits = model.w2.map((row, k) => row.reduce((sum, w, j) => sum + w * hidden[j], model.b2[k]));
  const scores = softmax(logits);
  return { inputs, hidden, logits, scores, action: ACTIONS[scores.indexOf(Math.max(...scores))] };
}
export function crossEntropy(logits: number[], target: number): number {
  const maximum = Math.max(...logits);
  return maximum - logits[target] + Math.log(logits.reduce((sum, v) => sum + Math.exp(v - maximum), 0));
}
export function loss(model: Model, example: Example): number {
  return crossEntropy(forward(model, example.scene).logits, ACTIONS.indexOf(example.action));
}
export function gradients(model: Model, example: Example): Parameters {
  const p = forward(model, example.scene);
  const outputError = p.scores.map((score, i) => score - (ACTIONS[i] === example.action ? 1 : 0));
  const hiddenError = p.hidden.map((activation, j) => (1 - activation * activation) * outputError.reduce((sum, delta, k) => sum + delta * model.w2[k][j], 0));
  return {
    w1: hiddenError.map(delta => p.inputs.map(input => delta * input)),
    b1: hiddenError,
    w2: outputError.map(delta => p.hidden.map(activation => delta * activation)),
    b2: outputError,
  };
}
export function applyGradients(model: Model, gradient: Parameters, learningRate: number): Model {
  return {
    ...model,
    w1: model.w1.map((row, j) => row.map((v, i) => v - learningRate * gradient.w1[j][i])),
    b1: model.b1.map((v, j) => v - learningRate * gradient.b1[j]),
    w2: model.w2.map((row, k) => row.map((v, j) => v - learningRate * gradient.w2[k][j])),
    b2: model.b2.map((v, k) => v - learningRate * gradient.b2[k]),
  };
}
export function train(initial: Model, examples: Example[], options: { epochs?: number; learningRate?: number } = {}): TrainResult {
  if (!examples.length) throw new Error('Collect at least one demonstration before training.');
  if (examples.length > 1000) throw new Error('Please use at most 1,000 examples.');
  const epochs = Math.max(1, Math.min(600, Math.floor(options.epochs ?? 240)));
  const learningRate = Math.max(0.001, Math.min(0.5, options.learningRate ?? 0.08));
  if (!Number.isFinite(epochs) || !Number.isFinite(learningRate)) throw new Error('Training settings must be finite numbers.');
  let model = cloneModel(initial);
  const first = examples[0];
  const gradient = gradients(model, first);
  const after = applyGradients(model, gradient, learningRate);
  const trace = {
    example: structuredClone(first), before: cloneModel(model), after: cloneModel(after), gradients: gradient,
    beforePrediction: forward(model, first.scene), afterPrediction: forward(after, first.scene),
    lossBefore: loss(model, first), lossAfter: loss(after, first), learningRate,
    parameter: { name: 'w2[0][0]', before: model.w2[0][0], gradient: gradient.w2[0][0], after: after.w2[0][0] },
  };
  const averageLoss = () => examples.reduce((sum, e) => sum + loss(model, e), 0) / examples.length;
  const history = [{ epoch: 0, loss: averageLoss() }];
  const random = seededRandom(initial.seed + initial.version * 1031);
  const indices = examples.map((_, i) => i);
  for (let epoch = 0; epoch < epochs; epoch++) {
    // The recorded first update really is the first update of this training job.
    if (epoch > 0) {
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
    }
    for (const i of indices) model = applyGradients(model, gradients(model, examples[i]), learningRate);
    if ((epoch + 1) % 10 === 0 || epoch + 1 === epochs) history.push({ epoch: epoch + 1, loss: averageLoss() });
  }
  model.version = initial.version + 1;
  model.id = `pip-${model.seed}-v${model.version}`;
  return { model, trace, history, steps: epochs * examples.length };
}
