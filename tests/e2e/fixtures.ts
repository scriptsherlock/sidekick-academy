import { createModel } from '../../src/core/network';
import { INITIAL_SCENES, referenceAction } from '../../src/core/datasets';
import type { SavedGame } from '../../src/core/types';

export function emptySave(): SavedGame {
  return {
    schemaVersion: 1, featureVersion: 1, datasetVersion: 0, examples: [], model: createModel(), stage: 0, unlocked: 0, round: 0,
    settings: { muted: true, captions: true, reducedMotion: true, simpleView: true },
  };
}

export function worstCaseSave(): SavedGame {
  const save = emptySave();
  const titles = [
    'The exceptionally tall lantern keeper’s garden gate beside the old Academy workshop and the stepping stones across the stream',
    'Đặng Thị Ngọc Hân’s lantern delivery beneath the willow arch — a careful route through the garden',
    'A clear little path — 王秀英 and Pip carry the last spark to the lighthouse',
    '<script>alert(1)</script> is just a scene title, not executable markup',
  ];
  save.examples = Array.from({ length: 1000 }, (_, i) => {
    const scene = { ...INITIAL_SCENES[i % INITIAL_SCENES.length], id: `stress-scene-${i}`, title: titles[i % titles.length] };
    return { id: `stress-example-${i}`, scene, action: referenceAction(scene), source: 'player' as const };
  });
  save.model.version = 1_000_000;
  save.model.id = 'pip-7-v1000000';
  save.datasetVersion = 1_000_000;
  return save;
}

export function oneExampleSave(): SavedGame {
  const save = emptySave();
  save.examples = [{ id: 'one-example', scene: { ...INITIAL_SCENES[0] }, action: 'jump', source: 'player' }];
  save.datasetVersion = 1;
  return save;
}
