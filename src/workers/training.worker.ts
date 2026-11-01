/// <reference lib="webworker" />
import { train } from '../core/network';
import type { TrainingRequest, TrainingResponse } from '../core/types';

self.onmessage = (event: MessageEvent<TrainingRequest>) => {
  const request = event.data;
  if (request.type !== 'train') return;
  let response: TrainingResponse;
  try {
    const result = train(request.model, request.examples, { epochs: request.epochs, learningRate: request.learningRate });
    response = { type: 'complete', jobId: request.jobId, datasetVersion: request.datasetVersion, result };
  } catch (error) {
    response = { type: 'error', jobId: request.jobId, datasetVersion: request.datasetVersion, message: error instanceof Error ? error.message : 'Training could not finish.' };
  }
  self.postMessage(response);
};
