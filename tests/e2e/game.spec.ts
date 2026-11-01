import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { oneExampleSave, worstCaseSave } from './fixtures';
import { readFile } from 'node:fs/promises';
import { importGame } from '../../src/core/persistence';

async function demonstrate(page: Page, action: 'Jump' | 'Duck' | 'Continue') {
  await page.getByRole('button', { name: action, exact: true }).click();
  const keep = page.getByRole('button', { name: 'Keep example', exact: true });
  await expect(keep).toBeEnabled();
  await keep.click();
}

test('examples do not change the network; explicit training, frozen run and rewind work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByTestId('examples-count')).toContainText('0');
  const initialVersion = await page.getByTestId('model-version').innerText();

  await demonstrate(page, 'Jump');
  await page.getByRole('button', { name: 'Next scene', exact: true }).click();
  await demonstrate(page, 'Duck');
  await page.getByRole('button', { name: 'Next scene', exact: true }).click();
  await demonstrate(page, 'Continue');
  await expect(page.getByTestId('examples-count')).toContainText('3');
  await expect(page.getByTestId('model-version')).toHaveText(initialVersion);

  await page.getByRole('button', { name: 'Next mission', exact: true }).click();
  await page.getByRole('button', { name: 'Next mission', exact: true }).click();
  await page.getByRole('button', { name: 'Train Pip', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Pip’s notebook' })).toBeVisible();
  await page.getByRole('button', { name: 'Train now', exact: true }).click();
  await expect(page.getByTestId('model-version')).not.toHaveText(initialVersion);
  const trainedVersion = await page.getByTestId('model-version').innerText();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Run Pip', exact: true }).click();
  await expect(page.getByTestId('run-summary')).toBeVisible();
  await expect(page.getByTestId('model-version')).toHaveText(trainedVersion);
  await page.getByRole('button', { name: /^Rewind/ }).first().click();
  await expect(page.getByRole('dialog', { name: 'Pip’s notebook' })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText(/model|snapshot/i);
  await page.keyboard.press('Escape');

  await page.reload();
  await expect(page.getByTestId('examples-count')).toContainText('3');
  await expect(page.getByTestId('model-version')).toHaveText(trainedVersion);
  expect(errors).toEqual([]);
});

test('initial controls have accessible names, keyboard focus, and no serious axe issues', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Jump', exact: true })).toBeVisible();
  await page.keyboard.press('Tab');
  const focusTag = await page.locator(':focus').evaluate(element => element.tagName);
  expect(['A', 'BUTTON', 'INPUT']).toContain(focusTag);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.filter(issue => issue.impact === 'serious' || issue.impact === 'critical').map(issue => ({ id: issue.id, nodes: issue.nodes.map(node => ({ target: node.target, failure: node.failureSummary })) }))).toEqual([]);
});

test('320px layout keeps action controls reachable without horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const action of ['Jump', 'Duck', 'Continue']) {
    const button = page.getByRole('button', { name: action, exact: true });
    await expect(button).toBeVisible();
    const bounds = await button.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.width).toBeGreaterThanOrEqual(44);
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport + 1);
});



test('validated import handles one and 1,000 examples, rejects broken saves, and reset restores untrained state', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const fileInput = page.getByLabel('Import progress', { exact: true });
  await fileInput.setInputFiles({ name: 'one-example.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(oneExampleSave())) });
  await expect(page.getByRole('dialog')).toContainText('Progress imported and checked.');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export progress', exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('sidekick-academy-progress.json');
  const downloadedPath = await download.path();
  expect(importGame(await readFile(downloadedPath!, 'utf8')).examples).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toContainText('1');

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import progress', { exact: true }).setInputFiles({ name: 'worst-case.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(worstCaseSave())) });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toContainText('1000');
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  await expect(page.getByRole('dialog')).toContainText('1,000');
  await expect(page.getByRole('dialog').getByText('<script>alert(1)</script> is just a scene title, not executable markup', { exact: false }).first()).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import progress', { exact: true }).setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{bad json') });
  await expect(page.getByRole('dialog')).toContainText('not valid JSON');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toContainText('1000');

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Start a fresh adventure', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, start fresh', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toContainText('0');
  await expect(page.getByTestId('model-version')).toContainText('untrained');
});




 test('notebook tab keyboard navigation and settings retain accessible text', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  const network = page.getByRole('tab', { name: 'Network', exact: true });
  await network.click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Training update', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Examples', exact: true }).click();
  const notebookAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(notebookAxe.violations.filter(issue => issue.impact === 'serious' || issue.impact === 'critical').map(issue => ({ id: issue.id, targets: issue.nodes.map(node => node.target) }))).toEqual([]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: /^Show captions/ })).toBeChecked();
  const settingsAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(settingsAxe.violations.filter(issue => issue.impact === 'serious' || issue.impact === 'critical').map(issue => ({ id: issue.id, targets: issue.nodes.map(node => node.target) }))).toEqual([]);
});
