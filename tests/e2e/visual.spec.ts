import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import os from 'node:os';

test('capture desktop, mobile and notebook plus actual render measurements', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Jump', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByText('Development performance', { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');
  await page.screenshot({ path: 'docs/preview-desktop.png', fullPage: true });
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  await page.getByRole('tab', { name: 'Pip’s brain', exact: true }).click();
  await page.screenshot({ path: 'docs/preview-notebook.png', fullPage: true });
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'docs/preview-mobile.png', fullPage: true });

  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.getByRole('button', { name: 'Run Pip', exact: true }).click();
  const frames = await page.evaluate(() => new Promise<number[]>(resolve => {
    const intervals: number[] = [];
    let previous: number | null = null;
    function frame(now: number) {
      if (previous !== null) intervals.push(now - previous);
      previous = now;
      if (intervals.length === 180) resolve(intervals);
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }));
  await expect(page.getByTestId('run-summary')).toBeVisible({ timeout: 20_000 });
  const gpu = await page.evaluate(() => {
    const canvas = document.querySelector('.world-root canvas') as HTMLCanvasElement | null;
    const gl = canvas?.getContext('webgl2');
    if (!gl) return { renderer: 'Unavailable', vendor: 'Unavailable' };
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: String(extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)), vendor: String(extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)) };
  });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByText('Development performance', { exact: true }).click();
  const callbackSample = await page.getByText(/^Measured preview:/).innerText();
  const sorted = [...frames].sort((a, b) => a - b);
  const round = (value: number) => Number(value.toFixed(2));
  await writeFile('docs/render-performance.json', JSON.stringify({
    observedAt: new Date().toISOString(), browser: browser.version(), viewport: page.viewportSize(),
    hardware: { cpu: os.cpus()[0]?.model, logicalProcessors: os.cpus().length, totalMemoryGiB: round(os.totalmem() / 1024 ** 3), os: os.type(), release: os.release(), architecture: os.arch() },
    gpu, callbackSample,
    frameSample: { count: frames.length, totalMs: round(frames.reduce((sum, value) => sum + value, 0)), meanMs: round(frames.reduce((sum, value) => sum + value, 0) / frames.length), medianMs: round(sorted[Math.floor(sorted.length / 2)]), p95Ms: round(sorted[Math.floor(sorted.length * 0.95)]), over25Ms: frames.filter(value => value > 25).length, over50Ms: frames.filter(value => value > 50).length },
    method: '180 consecutive requestAnimationFrame intervals starting during an autonomous 3D run. Callback sample is the most recent three-second World renderer summary read after the run. Headless desktop Chromium; not a school-device or physical-touch measurement.',
  }, null, 2), 'utf8');
});
