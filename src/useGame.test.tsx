// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGame } from './useGame';
import { createModel, forward, train } from './core/network';
import { INITIAL_SCENES, starterExamples, courseFor, geometryKey, referenceAction } from './core/datasets';
import { isCurrentTrainingResponse } from './core/trainingProtocol';
import type { SavedGame, TrainingRequest, TrainingResponse } from './core/types';

const storage = vi.hoisted(() => ({ load: vi.fn<() => Promise<SavedGame | null>>(), save: vi.fn<() => Promise<void>>() }));
vi.mock('./core/persistence', async importOriginal => ({ ...await importOriginal<typeof import('./core/persistence')>(), loadGame: storage.load, saveGame: storage.save }));

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<TrainingResponse>) => void) | null = null;
  onerror: (() => void) | null = null;
  request: TrainingRequest | null = null;
  terminated = false;
  constructor() { FakeWorker.instances.push(this); }
  postMessage(request: TrainingRequest) { this.request = request; }
  terminate() { this.terminated = true; }
  // Deliberately invoke a queued handler even after termination to exercise the
  // application guard rather than relying only on a browser's worker teardown.
  complete(): void {
    const request = this.request!;
    this.onmessage?.({ data: { type: 'complete', jobId: request.jobId, datasetVersion: request.datasetVersion, result: train(request.model, request.examples, { epochs: 1 }) } } as MessageEvent<TrainingResponse>);
  }
}
beforeEach(() => {
  storage.load.mockResolvedValue(null);
  storage.save.mockResolvedValue(undefined);
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('keeps a valid notebook when a starter pack would exceed its capacity', async () => {
  const { result } = renderHook(() => useGame());
  await waitFor(() => expect(result.current.s.loaded).toBe(true));
  const examples = Array.from({ length: 1000 }, (_, i) => ({ ...starterExamples()[i % 4], id: `player-${i}` }));
  act(() => result.current.dataset(examples));
  const version = result.current.s.datasetVersion;
  act(() => result.current.dataset([...examples, ...starterExamples()]));
  expect(result.current.s.examples).toHaveLength(1000);
  expect(result.current.s.datasetVersion).toBe(version);
  expect(result.current.s.notice).toContain('Remove some');
});

describe('training job lifecycle', () => {
  it('accepts current success/error responses and rejects either obsolete identity component', () => {
    const response: TrainingResponse = { type: 'error', jobId: 4, datasetVersion: 9, message: 'Example error' };
    expect(isCurrentTrainingResponse(response, 4, 9)).toBe(true);
    expect(isCurrentTrainingResponse(response, 5, 9)).toBe(false);
    expect(isCurrentTrainingResponse(response, 4, 10)).toBe(false);
    const success: TrainingResponse = { type: 'complete', jobId: 4, datasetVersion: 9, result: train(createModel(), starterExamples(), { epochs: 1 }) };
    expect(isCurrentTrainingResponse(success, 4, 9)).toBe(true);
    expect(isCurrentTrainingResponse(success, 4, 10)).toBe(false);
  });
  it('terminates work after an example edit and ignores its queued completion', async () => {
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.s.loaded).toBe(true));
    act(() => result.current.dataset(starterExamples()));
    act(() => result.current.trainNow());
    const oldWorker = FakeWorker.instances[0];
    expect(result.current.s.training).toBe(true);
    act(() => result.current.dataset(starterExamples().slice(1)));
    expect(oldWorker.terminated).toBe(true);
    const changedVersion = result.current.s.datasetVersion;
    act(() => oldWorker.complete());
    expect(result.current.s.datasetVersion).toBe(changedVersion);
    expect(result.current.s.model.version).toBe(0);
    expect(result.current.s.trained).toBeNull();
    expect(result.current.s.training).toBe(false);
  });
  it('ignores cancelled work after reset even when dataset counters restart', async () => {
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.s.loaded).toBe(true));
    act(() => result.current.dataset(starterExamples()));
    act(() => result.current.trainNow());
    const oldWorker = FakeWorker.instances[0];
    act(() => result.current.reset());
    act(() => oldWorker.complete());
    expect(oldWorker.terminated).toBe(true);
    expect(result.current.s.examples).toEqual([]);
    expect(result.current.s.model).toEqual(createModel());
    expect(result.current.s.notice).toContain('fresh adventure');
  });
  it('accepts the latest job while an earlier queued response cannot overwrite it', async () => {
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.s.loaded).toBe(true));
    act(() => result.current.dataset(starterExamples()));
    act(() => result.current.trainNow());
    const oldWorker = FakeWorker.instances[0];
    act(() => result.current.stopTraining());
    act(() => result.current.trainNow());
    const latestWorker = FakeWorker.instances[1];
    act(() => latestWorker.complete());
    const accepted = structuredClone(result.current.s.model);
    expect(accepted.version).toBe(1);
    act(() => oldWorker.complete());
    expect(result.current.s.model).toEqual(accepted);
    expect(result.current.s.trained?.trace).toBeDefined();
    expect(result.current.s.training).toBe(false);
  });
  it('restores faithful recorded decisions, genuine teaching trace and lighthouse completion', async () => {
    const model = createModel();
    const training = train(model, starterExamples(), { epochs: 10 });
    const scene = INITIAL_SCENES[0];
    storage.load.mockResolvedValue({ schemaVersion: 1, featureVersion: 1, datasetVersion: 1, model: training.model, examples: starterExamples(), stage: 6, unlocked: 6, round: 1, settings: { muted: true, captions: true, reducedMotion: true, simpleView: true }, completed: true, session: { records: [{ scene, model, action: forward(model, scene).action, mode: 'run' }], training, runModel: model } });
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.s.loaded).toBe(true));
    expect(result.current.s.completed).toBe(true);
    expect(result.current.s.trained).toEqual(training);
    expect(result.current.s.records[0].prediction).toEqual(forward(model, scene));
    expect(result.current.s.records[0].model).toEqual(model);
    expect(result.current.s.model).toEqual(training.model);
  });
});

it('keeps the restored lighthouse when an earlier chapter is replayed', async()=>{
 const model=createModel();storage.load.mockResolvedValue({schemaVersion:1,featureVersion:1,datasetVersion:0,model,examples:[],stage:4,unlocked:6,round:0,settings:{muted:true,captions:true,reducedMotion:true,simpleView:true},completed:true});
 const {result}=renderHook(()=>useGame());await waitFor(()=>expect(result.current.s.loaded).toBe(true));act(()=>result.current.run());for(let i=0;i<3;i++)act(()=>result.current.onComplete());expect(result.current.s.runDone).toBe(true);expect(result.current.s.completed).toBe(true);
});
it('skips every imported revealed geometry when choosing a fresh final course',async()=>{
 const examples=Array.from({length:110},(_,i)=>courseFor(6,i+1)).flat().map(scene=>({id:scene.id,scene:{...scene,split:'training' as const},action:referenceAction(scene),source:'revealed' as const}));
 storage.load.mockResolvedValue({schemaVersion:1,featureVersion:1,datasetVersion:1,model:createModel(),examples,stage:6,unlocked:6,round:0,settings:{muted:true,captions:true,reducedMotion:true,simpleView:true}});
 const {result}=renderHook(()=>useGame());await waitFor(()=>expect(result.current.s.loaded).toBe(true));act(()=>result.current.run());expect(result.current.s.round).toBeGreaterThan(110);const used=new Set(examples.map(e=>geometryKey(e.scene)));expect(result.current.course.some(scene=>used.has(geometryKey(scene)))).toBe(false);
});
