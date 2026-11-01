import type { Action, Example, Scene } from './types';
import { seededRandom } from './network';

export const DATASET_SCHEMA_VERSION = 1;
export const INITIAL_SCENES: Scene[] = [
  { id: 'training-barrier', title: 'The garden gate', barrier: 0.65, gap: 0, clearance: 3, beacon: 0.9, split: 'training' },
  { id: 'training-arch', title: 'The willow arch', barrier: 0, gap: 0, clearance: 0.8, beacon: 0.2, split: 'training' },
  { id: 'training-clear', title: 'A clear little path', barrier: 0, gap: 0, clearance: 3, beacon: 0.55, split: 'training' },
  { id: 'training-gap', title: 'A little stream', barrier: 0, gap: 0.95, clearance: 3, beacon: 0.9, split: 'training' },
];
export function referenceAction(scene: Scene): Action {
  if (scene.barrier > 0 || scene.gap > 0) return 'jump';
  if (scene.clearance < 1.2) return 'duck';
  return 'continue';
}
export function geometryKey(scene: Scene): string {
  return [scene.barrier, scene.gap, scene.clearance].map(n => n.toFixed(6)).join('|');
}
export function courseFor(stage: number, round = 0): Scene[] {
  if (stage < 3) return INITIAL_SCENES.map(s => ({ ...s }));
  const split = stage === 6 ? 'final' : 'practice';
  const prefix = `${split}-${stage}-${round}`;
  // Fresh rounds vary measured geometry substantially, not merely IDs/brightness.
  const random = seededRandom(stage * 7919 + round * 104729);
  const vary = (value: number, lower: number, upper: number, magnitude: number) => round === 0 ? value : Math.max(lower, Math.min(upper, value + (random() - 0.5) * magnitude));
  const offset = 0;
  const scene = (id: string, title: string, barrier: number, gap: number, clearance: number, beacon: number): Scene => ({
    id: `${prefix}-${id}`, title,
    barrier: barrier === 0 ? 0 : vary(barrier, 0.25, 1.1, 0.4),
    gap: gap === 0 ? 0 : vary(gap, 0.5, 1.95, 0.65),
    clearance: clearance === 3 ? 3 : vary(clearance, 0.58, 2.98, clearance > 1.2 ? 0.5 : 0.24),
    beacon: round === 0 ? beacon : random(), split,
  });
  if (stage === 3) return [scene('bank', 'The far stream bank', 0, 1.45 + offset, 3, 0.35), scene('gate', 'The stream-crossing beam', 0.3, 1.1, 3, 0.45), scene('arch', 'The stone arch', 0, 0, 0.72 + offset, 0.75)];
  if (stage === 4) return [scene('workshop', 'Under the workshop beam', 0, 0, 0.66 + offset, 0.98), scene('crate', 'The little crate', 0.43 + offset, 0, 3, 0.05), scene('steps', 'The workshop stepping stones', 0, 1.18 + offset, 3, 0.5)];
  if (stage === 5) return [scene('beacon', 'Muddle Meadow gate', 0.58 + offset, 0, 3, 0.02), scene('moss', 'Muddle Meadow arch', 0, 0, 0.93 + offset, 1), scene('clearing', 'The bright clearing', 0, 0, 2.6 + offset, 0.98)];
  return [scene('bridge', 'The lighthouse bridge', 0, 1.63 + offset, 3, 0.12), scene('door', 'The lighthouse doorway', 0, 0, 0.87 + offset, 0.94), scene('wall', 'The final garden wall', 0.76 + offset, 0, 3, 0.18), scene('delivery', 'The lantern delivery path', 0, 0, 2.9 + offset, 0.33)];
}
/** Visible optional example pack; never loaded into a new game automatically. */
export function starterExamples(): Example[] {
  return INITIAL_SCENES.map((scene, i) => ({ id: `starter-${i}`, scene: { ...scene }, action: referenceAction(scene), source: 'starter' }));
}
export function benchmarkTrainingExamples(): Example[] {
  const scenes: Scene[] = [];
  for (const beacon of [0.1, 0.5, 0.9]) {
    for (const barrier of [0.3, 0.65, 0.95]) scenes.push({ id: `bench-barrier-${barrier}-${beacon}`, title: 'Benchmark barrier', barrier, gap: 0, clearance: 3, beacon, split: 'training' });
    for (const gap of [0.65, 1, 1.4]) scenes.push({ id: `bench-gap-${gap}-${beacon}`, title: 'Benchmark gap', barrier: 0, gap, clearance: 3, beacon, split: 'training' });
    for (const clearance of [0.65, 0.8, 1]) scenes.push({ id: `bench-arch-${clearance}-${beacon}`, title: 'Benchmark arch', barrier: 0, gap: 0, clearance, beacon, split: 'training' });
    scenes.push({ id: `bench-clear-${beacon}`, title: 'Benchmark clear path', barrier: 0, gap: 0, clearance: 3, beacon, split: 'training' });
  }
  return scenes.map((scene, i) => ({ id: `bench-${i}`, scene, action: referenceAction(scene), source: 'starter' }));
}
