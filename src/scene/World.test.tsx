// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_SCENES, referenceAction } from '../core/datasets';
import { SimpleWorld, type WorldProps } from './World';

vi.mock('@react-three/drei', () => ({ RoundedBox: () => null }));
vi.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: vi.fn(), useThree: vi.fn() }));

let now = 0;
let serial = 0;
let frames = new Map<number, FrameRequestCallback>();
beforeEach(() => {
  now = 0; serial = 0; frames = new Map();
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.set(++serial, callback); return serial; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames.delete(id); });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function advance(milliseconds: number) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 25) {
    now += 25;
    const pending = [...frames.values()]; frames.clear();
    act(() => { for (const callback of pending) callback(now); });
  }
}

describe('simpler-view physical playback lifecycle', () => {
  it('completes four consecutive autonomous scene/action identities once each', () => {
    const completed = vi.fn();
    function Course() {
      const [index, setIndex] = useState(0);
      const scene = INITIAL_SCENES[Math.min(index, INITIAL_SCENES.length - 1)];
      return <><output data-testid="crossings">{index}</output><SimpleWorld scene={scene} action={index < 4 ? referenceAction(scene) : null} playId={index + 1} paused={false} reducedMotion lit={0} onComplete={result => { completed(result); setIndex(i => i + 1); }} /></>;
    }
    const view = render(<Course />);
    advance(8500);
    expect(view.getByTestId('crossings').textContent).toBe('4');
    expect(completed).toHaveBeenCalledTimes(4);
    expect(completed.mock.calls.every(([result]) => result.safe)).toBe(true);
  });
  it('retains progress through a pause and resumes despite fresh equivalent scene objects', () => {
    const completed = vi.fn();
    const props: WorldProps = { scene: { ...INITIAL_SCENES[0] }, action: 'jump', playId: 1, paused: false, reducedMotion: true, lit: 0, onComplete: completed };
    const view = render(<SimpleWorld {...props} />);
    advance(900);
    const pip = view.container.querySelector('.simple-world svg > g:nth-of-type(2)')!;
    const before = pip.getAttribute('transform');
    view.rerender(<SimpleWorld {...props} scene={{ ...INITIAL_SCENES[0] }} paused />);
    advance(2500);
    expect(pip.getAttribute('transform')).toBe(before);
    expect(completed).not.toHaveBeenCalled();
    view.rerender(<SimpleWorld {...props} scene={{ ...INITIAL_SCENES[0] }} paused={false} />);
    advance(1300);
    expect(completed).toHaveBeenCalledTimes(1);
    advance(3000);
    expect(completed).toHaveBeenCalledTimes(1);
  });
});
