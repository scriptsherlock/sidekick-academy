import type { Action, Scene, SimulationFrame, SimulationResult } from './types';

export const FIXED_TIMESTEP = 1 / 60;
export const PHYSICS = { startX: -2.8, endX: 2.8, speed: 2.8, gravity: 8, jumpVelocity: 5.8, jumpStartX: -1.9, bodyHalfWidth: 0.22, standingHeight: 1.2, duckHeight: 0.55 } as const;

/** Deterministic body-vs-world collision. No reference action is consulted. */
export function simulate(scene: Scene, action: Action): SimulationResult {
  const frames: SimulationFrame[] = [];
  let y = 0, vy = 0, jumped = false, collisionAt = -1, safe = true;
  let reason = 'Pip crossed safely.';
  const height = action === 'duck' ? PHYSICS.duckHeight : PHYSICS.standingHeight;
  const duration = (PHYSICS.endX - PHYSICS.startX) / PHYSICS.speed;
  for (let step = 0; step <= Math.round(duration / FIXED_TIMESTEP); step++) {
    const t = step * FIXED_TIMESTEP;
    let x = PHYSICS.startX + PHYSICS.speed * t;
    if (safe && action === 'jump' && !jumped && x >= PHYSICS.jumpStartX) { vy = PHYSICS.jumpVelocity; jumped = true; }
    if (safe && jumped) { y = Math.max(0, y + vy * FIXED_TIMESTEP); vy -= PHYSICS.gravity * FIXED_TIMESTEP; }
    if (safe) {
      const bodyOverBarrier = Math.abs(x) < 0.35 + PHYSICS.bodyHalfWidth;
      const bodyUnderArch = Math.abs(x) < 0.55 + PHYSICS.bodyHalfWidth;
      const feetOverGap = scene.gap > 0 && Math.abs(x) < scene.gap / 2;
      if (scene.barrier > 0 && bodyOverBarrier && y < scene.barrier) { safe = false; reason = 'Pip bumped into the ground barrier.'; }
      else if (scene.clearance < 3 && bodyUnderArch && y + height > scene.clearance) { safe = false; reason = 'Pip bumped the low arch.'; }
      else if (feetOverGap && y <= 0.001) { safe = false; reason = 'The rescue bubble caught Pip in the gap.'; }
      if (!safe) collisionAt = step;
    }
    let pose: SimulationFrame['pose'] = action === 'duck' ? 'duck' : y > 0 ? 'jump' : 'walk';
    if (!safe) {
      const recoveryTime = (step - collisionAt) * FIXED_TIMESTEP;
      pose = recoveryTime < 0.3 ? 'bump' : 'recovery';
      x = PHYSICS.startX + PHYSICS.speed * collisionAt * FIXED_TIMESTEP;
      y = pose === 'recovery' ? 0.2 + Math.sin(Math.min(1, recoveryTime) * Math.PI) * 0.3 : Math.max(0, y - 0.04);
    }
    frames.push({ t, x, y, height, pose });
  }
  return { safe, reason, frames, duration };
}
export function frameAt(result: SimulationResult, progress: number): SimulationFrame {
  return result.frames[Math.min(result.frames.length - 1, Math.max(0, Math.floor(progress * (result.frames.length - 1))))];
}
