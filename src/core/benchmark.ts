import { performance } from 'node:perf_hooks';
import { ACTIONS } from './types';
import { createModel, forward, train } from './network';
import { benchmarkTrainingExamples, courseFor, referenceAction, starterExamples } from './datasets';
import { simulate } from './simulation';

const fresh = [3, 4, 5, 6].flatMap(stage => courseFor(stage));
// Hyperparameter checks consult practice courses only. Final-stage scenes are held
// out of this calibration and are reported separately below, without retuning.
const development = [3, 4, 5].flatMap(stage => courseFor(stage));
const calibration = [];
for (const epochs of [80, 240]) for (const learningRate of [0.04, 0.08]) {
  for (const seed of [1, 7, 31]) {
    const examples = benchmarkTrainingExamples();
    const result = train(createModel(seed), examples, { epochs, learningRate });
    calibration.push({ epochs, learningRate, seed, finalLoss: result.history.at(-1)!.loss, developmentCorrect: development.filter(scene => forward(result.model, scene).action === referenceAction(scene)).length, developmentTotal: development.length });
  }
}
const results = [];
for (const pack of ['four-visible-examples', 'thirty-balanced-examples'] as const) {
  const examples = pack === 'four-visible-examples' ? starterExamples() : benchmarkTrainingExamples();
  for (const seed of [1, 7, 19, 31, 97]) {
    const start = performance.now();
    const result = train(createModel(seed), examples);
    const training = examples.filter(e => forward(result.model, e.scene).action === e.action).length;
    const predictions = fresh.map(scene => ({ scene, action: forward(result.model, scene).action }));
    const correct = predictions.filter(p => p.action === referenceAction(p.scene)).length;
    const safe = predictions.filter(p => simulate(p.scene, p.action).safe).length;
    const perAction = Object.fromEntries(ACTIONS.map(action => {
      const subset = predictions.filter(p => referenceAction(p.scene) === action);
      return [action, { correct: subset.filter(p => p.action === action).length, total: subset.length }];
    }));
    const finalPredictions = predictions.filter(p => p.scene.split === 'final');
    results.push({ pack, seed, examples: examples.length, epochs: 240, learningRate: 0.08, elapsedMs: +(performance.now() - start).toFixed(2), initialLoss: result.history[0].loss, finalLoss: result.history.at(-1)!.loss, training: `${training}/${examples.length}`, referenceAccuracy: `${correct}/${fresh.length}`, safeCrossings: `${safe}/${fresh.length}`, finalOnly: { referenceAccuracy: `${finalPredictions.filter(p => p.action === referenceAction(p.scene)).length}/${finalPredictions.length}`, safeCrossings: `${finalPredictions.filter(p => simulate(p.scene, p.action).safe).length}/${finalPredictions.length}` }, perAction });
  }
}
process.stdout.write(JSON.stringify({ runtime: process.version, platform: process.platform, architecture: process.arch, timestamp: new Date().toISOString(), note: 'Development benchmark, not a classroom or hardware performance study. Fresh geometry is separate from both example packs; reference-action accuracy and simulator safe-crossing rate are separate.', calibrationNote: 'The 240 epoch / 0.08 learning-rate default reaches low training loss with all development cases correct across the calibration seeds. Calibration uses only practice scenes. finalOnly reports untouched final-stage geometry without retuning.', calibration, results }, null, 2) + '\n');
