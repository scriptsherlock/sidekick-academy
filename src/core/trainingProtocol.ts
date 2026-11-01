import type { TrainingResponse } from './types';

/** A cancelled/replaced job and an edited dataset both invalidate worker output. */
export function isCurrentTrainingResponse(response: TrainingResponse, jobId: number, datasetVersion: number): boolean {
  return response.jobId === jobId && response.datasetVersion === datasetVersion;
}
