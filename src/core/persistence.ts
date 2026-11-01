import { ACTIONS, type Example, type Model, type Parameters, type PersistedDecision, type Prediction, type SavedGame, type SavedSession, type Scene, type TrainResult, type UpdateTrace } from './types';
import { applyGradients, cloneModel, forward, gradients, loss } from './network';

const DATABASE = 'sidekick-academy';
const STORE = 'game';
const MAX_IMPORT_BYTES = 2_000_000;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const integer = (value: unknown, min: number, max: number): value is number => finite(value, min, max) && Number.isInteger(value);
const shortString = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 200;
function validScene(value: unknown): value is Scene {
  return isObject(value) && shortString(value.id) && shortString(value.title) && finite(value.barrier, 0, 1.2) && finite(value.gap, 0, 2.4) && finite(value.clearance, 0.55, 3) && finite(value.beacon, 0, 1) && ['training', 'practice', 'final'].includes(value.split as string);
}
function validExample(value: unknown): value is Example {
  return isObject(value) && shortString(value.id) && validScene(value.scene) && ACTIONS.includes(value.action as typeof ACTIONS[number]) && ['player', 'starter', 'revealed'].includes(value.source as string);
}
function vector(value: unknown, length: number): boolean {
  return Array.isArray(value) && value.length === length && value.every(v => finite(v, -1_000_000, 1_000_000));
}
function matrix(value: unknown, rows: number, columns: number): boolean {
  return Array.isArray(value) && value.length === rows && value.every(row => vector(row, columns));
}
function validParameters(value: unknown): value is Parameters {
  return isObject(value) && matrix(value.w1, 6, 4) && vector(value.b1, 6) && matrix(value.w2, 3, 6) && vector(value.b2, 3);
}
export function validModel(value: unknown): value is Model {
  return isObject(value) && shortString(value.id) && integer(value.seed, 0, 0xFFFFFFFF) && integer(value.version, 0, Number.MAX_SAFE_INTEGER) && value.featureVersion === 1 && validParameters(value);
}
function sameNumbers(actual: unknown, expected: unknown): boolean {
  if (typeof expected === 'number') return typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-10 * Math.max(1, Math.abs(expected));
  return Array.isArray(expected) && Array.isArray(actual) && actual.length === expected.length && expected.every((v, i) => sameNumbers(actual[i], v));
}
function sameParameters(actual: Parameters, expected: Parameters): boolean {
  return (['w1', 'b1', 'w2', 'b2'] as const).every(key => sameNumbers(actual[key], expected[key]));
}
function samePrediction(actual: unknown, expected: Prediction): boolean {
  return isObject(actual) && actual.action === expected.action && ['inputs', 'hidden', 'logits', 'scores'].every(key => sameNumbers(actual[key], expected[key as keyof Prediction]));
}
function cleanScene(scene: Scene): Scene {
  return { id: scene.id, title: scene.title, barrier: scene.barrier, gap: scene.gap, clearance: scene.clearance, beacon: scene.beacon, split: scene.split };
}
function cleanExample(example: Example): Example {
  return { id: example.id, scene: cleanScene(example.scene), action: example.action, source: example.source };
}
function cleanModel(model: Model): Model {
  return cloneModel({ id: model.id, seed: model.seed, version: model.version, featureVersion: 1, w1: model.w1, b1: model.b1, w2: model.w2, b2: model.b2 });
}
function validateTrace(value: unknown): UpdateTrace {
  if (!isObject(value) || !validModel(value.before) || !validModel(value.after) || !validExample(value.example) || !validParameters(value.gradients) || !finite(value.learningRate, 0.001, 0.5)) throw new Error('This save contains an invalid teaching trace.');
  const before = cleanModel(value.before), after = cleanModel(value.after), example = cleanExample(value.example);
  const actualGradients = gradients(before, example);
  const expectedAfter = applyGradients(before, actualGradients, value.learningRate);
  const beforePrediction = forward(before, example.scene), afterPrediction = forward(after, example.scene);
  const lossBefore = loss(before, example), lossAfter = loss(after, example);
  const parameter = value.parameter;
  if (before.id !== after.id || before.seed !== after.seed || before.version !== after.version || !sameParameters(value.gradients, actualGradients) || !sameParameters(after, expectedAfter) || !samePrediction(value.beforePrediction, beforePrediction) || !samePrediction(value.afterPrediction, afterPrediction) || !sameNumbers(value.lossBefore, lossBefore) || !sameNumbers(value.lossAfter, lossAfter) || !isObject(parameter) || parameter.name !== 'w2[0][0]' || !sameNumbers(parameter.before, before.w2[0][0]) || !sameNumbers(parameter.gradient, actualGradients.w2[0][0]) || !sameNumbers(parameter.after, after.w2[0][0])) throw new Error('This save contains a teaching trace that does not match its recorded network update.');
  return { example, before, after, gradients: actualGradients, beforePrediction, afterPrediction, lossBefore, lossAfter, learningRate: value.learningRate, parameter: { name: 'w2[0][0]', before: before.w2[0][0], gradient: actualGradients.w2[0][0], after: after.w2[0][0] } };
}
function validateTraining(value: unknown): TrainResult {
  if (!isObject(value) || !validModel(value.model) || !Array.isArray(value.history) || value.history.length < 2 || value.history.length > 601 || !integer(value.steps, 1, 600_000)) throw new Error('This save contains invalid training history.');
  const trace = validateTrace(value.trace);
  let previousEpoch = -1;
  for (const point of value.history) {
    if (!isObject(point) || !integer(point.epoch, 0, 600) || point.epoch <= previousEpoch || !finite(point.loss, 0, 1e12)) throw new Error('This save contains invalid loss measurements.');
    previousEpoch = point.epoch;
  }
  const history = value.history as { epoch: number; loss: number }[];
  if (history[0].epoch !== 0 || value.steps < previousEpoch || value.steps > previousEpoch * 1000 || value.model.seed !== trace.before.seed || value.model.version !== trace.before.version + 1) throw new Error('This save contains inconsistent training history.');
  return { model: cleanModel(value.model), trace, history: history.map(point => ({ epoch: point.epoch, loss: point.loss })), steps: value.steps };
}
function validateSession(value: unknown): SavedSession {
  if (!isObject(value) || !Array.isArray(value.records) || value.records.length > 30) throw new Error('This save contains invalid decision history.');
  const records: PersistedDecision[] = value.records.map(record => {
    if (!isObject(record) || !validScene(record.scene) || !validModel(record.model) || !ACTIONS.includes(record.action as typeof ACTIONS[number]) || !['demo', 'run'].includes(record.mode as string)) throw new Error('This save contains an invalid recorded decision.');
    if (record.mode === 'run' && forward(record.model, record.scene).action !== record.action) throw new Error('A recorded autonomous action does not match its model snapshot.');
    return { scene: cleanScene(record.scene), model: cleanModel(record.model), action: record.action as PersistedDecision['action'], mode: record.mode as PersistedDecision['mode'] };
  });
  const session: SavedSession = { records };
  if (value.training !== undefined) session.training = validateTraining(value.training);
  if (value.runModel !== undefined) {
    if (!validModel(value.runModel)) throw new Error('This save contains an invalid frozen run model.');
    session.runModel = cleanModel(value.runModel);
  }
  return session;
}
export function validateGame(value: unknown): SavedGame {
  if (!isObject(value) || value.schemaVersion !== 1 || value.featureVersion !== 1 || !integer(value.datasetVersion, 0, Number.MAX_SAFE_INTEGER)) throw new Error('This save uses an unsupported data or feature version.');
  if (!Array.isArray(value.examples) || value.examples.length > 1000 || !value.examples.every(validExample)) throw new Error('This save contains invalid demonstrations.');
  if (new Set(value.examples.map(e => e.id)).size !== value.examples.length) throw new Error('Demonstration IDs must be unique.');
  if (!validModel(value.model)) throw new Error('This save contains invalid network parameters.');
  if (!integer(value.stage, 0, 6) || !integer(value.unlocked, 0, 6) || value.stage > value.unlocked || !integer(value.round, 0, 1_000_000)) throw new Error('This save contains invalid campaign progress.');
  const settings = value.settings;
  if (!isObject(settings) || !['muted', 'captions', 'reducedMotion', 'simpleView'].every(key => typeof settings[key] === 'boolean')) throw new Error('This save contains invalid settings.');
  if (value.completed !== undefined && typeof value.completed !== 'boolean') throw new Error('This save contains invalid lighthouse progress.');
  const optional: Pick<SavedGame, 'session' | 'completed'> = {};
  if (value.completed !== undefined) optional.completed = value.completed as boolean;
  if (value.session !== undefined) optional.session = validateSession(value.session);
  // Return only declared schema fields. Foreign properties never enter application state.
  return {
    schemaVersion: 1, featureVersion: 1, datasetVersion: value.datasetVersion,
    examples: value.examples.map(e => ({ id: e.id, action: e.action, source: e.source, scene: { id: e.scene.id, title: e.scene.title, barrier: e.scene.barrier, gap: e.scene.gap, clearance: e.scene.clearance, beacon: e.scene.beacon, split: e.scene.split } })),
    model: { id: value.model.id, seed: value.model.seed, version: value.model.version, featureVersion: 1, w1: value.model.w1.map(row => [...row]), b1: [...value.model.b1], w2: value.model.w2.map(row => [...row]), b2: [...value.model.b2] },
    stage: value.stage, unlocked: value.unlocked, round: value.round,
    settings: { muted: settings.muted as boolean, captions: settings.captions as boolean, reducedMotion: settings.reducedMotion as boolean, simpleView: settings.simpleView as boolean },
    ...optional,
  };
}
export function exportGame(game: SavedGame): string {
  return JSON.stringify(validateGame(game), null, 2);
}
export function importGame(text: string): SavedGame {
  if (text.length > MAX_IMPORT_BYTES) throw new Error('Please choose a save smaller than 2 MB.');
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  return validateGame(parsed);
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Browser storage is unavailable. Export your game to keep a copy.')); return; }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Browser storage could not open.'));
    request.onblocked = () => reject(new Error('Close other Academy tabs to upgrade storage.'));
  });
}
export async function saveGame(game: SavedGame): Promise<void> {
  const value = validateGame(game);
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(value, 'current');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save this game.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('The save was interrupted.'));
    });
  } finally { db.close(); }
}
export async function loadGame(): Promise<SavedGame | null> {
  const db = await openDatabase();
  try {
    return await new Promise<SavedGame | null>((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get('current');
      request.onsuccess = () => { try { resolve(request.result == null ? null : validateGame(request.result)); } catch (error) { reject(error); } };
      request.onerror = () => reject(request.error ?? new Error('Could not load your saved game.'));
    });
  } finally { db.close(); }
}
export async function clearGame(): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).delete('current');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not reset saved game.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('The reset was interrupted.'));
    });
  } finally { db.close(); }
}
