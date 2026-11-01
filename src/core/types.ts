export const ACTIONS = ['jump', 'duck', 'continue'] as const;
export type Action = typeof ACTIONS[number];
export type Split = 'training' | 'practice' | 'final';
export interface Scene {
  id: string;
  title: string;
  barrier: number;
  gap: number;
  clearance: number;
  beacon: number;
  split: Split;
}
export interface Example {
  id: string;
  scene: Scene;
  action: Action;
  source: 'player' | 'starter' | 'revealed';
}
export interface Parameters {
  w1: number[][];
  b1: number[];
  w2: number[][];
  b2: number[];
}
export interface Model extends Parameters {
  id: string;
  version: number;
  featureVersion: 1;
  seed: number;
}
export interface Prediction {
  inputs: number[];
  hidden: number[];
  logits: number[];
  scores: number[];
  action: Action;
}
export interface UpdateTrace {
  example: Example;
  before: Model;
  after: Model;
  gradients: Parameters;
  beforePrediction: Prediction;
  afterPrediction: Prediction;
  lossBefore: number;
  lossAfter: number;
  learningRate: number;
  parameter: { name: string; before: number; gradient: number; after: number };
}
export interface TrainResult {
  model: Model;
  history: { epoch: number; loss: number }[];
  trace: UpdateTrace;
  steps: number;
}
export interface SimulationFrame {
  t: number;
  x: number;
  y: number;
  height: number;
  pose: 'walk' | 'jump' | 'duck' | 'bump' | 'recovery';
}
export interface SimulationResult {
  safe: boolean;
  reason: string;
  frames: SimulationFrame[];
  duration: number;
}
export interface Settings {
  muted: boolean;
  captions: boolean;
  reducedMotion: boolean;
  simpleView: boolean;
}
export interface PersistedDecision {
  scene: Scene;
  model: Model;
  action: Action;
  mode: 'demo' | 'run';
}
export interface SavedSession {
  records: PersistedDecision[];
  training?: TrainResult;
  runModel?: Model;
}
export interface SavedGame {
  schemaVersion: 1;
  featureVersion: 1;
  datasetVersion: number;
  examples: Example[];
  model: Model;
  stage: number;
  unlocked: number;
  round: number;
  settings: Settings;
  completed?: boolean;
  session?: SavedSession;
}
export interface TrainingRequest {
  type: 'train';
  jobId: number;
  datasetVersion: number;
  model: Model;
  examples: Example[];
  epochs?: number;
  learningRate?: number;
}
export type TrainingResponse =
  | { type: 'complete'; jobId: number; datasetVersion: number; result: TrainResult }
  | { type: 'error'; jobId: number; datasetVersion: number; message: string };
