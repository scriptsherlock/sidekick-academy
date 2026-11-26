import { test, expect, type Page } from '@playwright/test';
import { emptySave, worstCaseSave } from './fixtures';
import { benchmarkTrainingExamples, INITIAL_SCENES, referenceAction, starterExamples } from '../../src/core/datasets';
import { createModel, forward } from '../../src/core/network';
import { simulate } from '../../src/core/simulation';
import type { SavedGame } from '../../src/core/types';

async function importSave(page: Page, save: SavedGame) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import progress', { exact: true }).setInputFiles({ name: 'test-adventure.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) });
  await expect(page.getByRole('dialog')).toContainText('Progress imported and checked.');
  await page.keyboard.press('Escape');
}
async function demonstrate(page: Page, action: 'Jump' | 'Duck' | 'Continue') {
  await page.getByRole('button', { name: action, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Keep example', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Keep example', exact: true }).click();
}
async function train(page: Page) {
  const before = await page.getByTestId('model-version').innerText();
  await page.getByRole('button', { name: 'Train Pip', exact: true }).click(); // One press: Pip practises straight away.
  await expect(page.getByTestId('model-version')).not.toHaveText(before);
  await page.keyboard.press('Escape');
}
async function run(page: Page) {
  await page.getByRole('button', { name: 'Run Pip', exact: true }).click();
  await expect(page.getByTestId('run-summary')).toBeVisible({ timeout: 20_000 });
}
async function advance(page: Page, heading: string) {
  const next = page.getByRole('button', { name: 'Next mission', exact: true });
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByTestId('stage-title')).toHaveText(heading);
}

test('seven chapters complete with visible balanced imported examples and actual worker training', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  const save = emptySave();
  save.examples = benchmarkTrainingExamples(); // Explicit visible import, not hidden/pretrained weights.
  save.datasetVersion = 1;
  await importSave(page, save);
  await expect(page.getByTestId('model-version')).toContainText('practised yet');
  await demonstrate(page, 'Jump');
  await advance(page, 'Show Pip the way.');
  await advance(page, 'A little practice. A big spark.');
  await train(page);
  await run(page);
  await advance(page, 'A new path awaits.');
  await run(page);
  await advance(page, 'Every bump tells a story.');
  await run(page);
  await page.getByRole('button', { name: 'Rewind', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Replaying changes no connections.');
  await page.keyboard.press('Escape');
  await demonstrate(page, 'Jump'); // Last scene is stepping stones; add a revealed demonstration.
  await train(page);
  await run(page);
  await page.getByRole('button', { name: 'Rewind', exact: true }).click();
  await page.keyboard.press('Escape');
  await advance(page, 'Follow the right clues.');
  await page.getByRole('button', { name: 'Change beacon', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Pip’s brain', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await run(page);
  await advance(page, 'Let your teaching shine.');
  const frozenVersion = await page.getByTestId('model-version').innerText();
  await expect(page.getByRole('button', { name: 'Jump', exact: true })).toBeDisabled();
  await run(page);
  await expect(page.getByTestId('model-version')).toHaveText(frozenVersion);
  await expect(page.getByTestId('run-summary')).toContainText('4 / 4 safe crossings');
  await expect(page.getByTestId('stage-title')).toHaveText('Look how far you’ve come.');
  await expect(page.getByText('The lighthouse is glowing. You did this, together.')).toBeVisible();
  await expect(page.locator('.saved-status')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.getByTestId('stage-title')).toHaveText('Look how far you’ve come.');
  await page.getByRole('button',{name:'CHAPTER 03 Spark Practice',exact:true}).click();
  await run(page);
  await expect(page.getByText('7 of 7 lanterns glowing',{exact:true})).toBeVisible();
  await page.getByRole('button', { name: /CHAPTER 01 Wake Pip/ }).click();
  await run(page);
  await expect(page.getByText('7 of 7 lanterns glowing', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.locator('.saved-status')).toContainText('Saved on this device');
  await page.reload();
  await expect(page.getByText('7 of 7 lanterns glowing', { exact: true })).toBeVisible();
});

test('an actual untrained-model mistake can be inspected, corrected and explicitly retrained', async ({ page }) => {
  const mistake = INITIAL_SCENES.find(scene => !simulate(scene, forward(createModel(), scene).action).safe);
  expect(mistake, 'The test needs an observed actual model error, not a fabricated failure').toBeDefined();
  await page.goto('/');
  await importSave(page, emptySave());
  await run(page);
  await page.getByRole('button', { name: 'Rewind', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(mistake!.title);
  await expect(page.getByRole('dialog')).toContainText(/bumped|rescue bubble/);
  await page.getByRole('button', { name: 'Improve this example', exact: false }).click();
  const action = referenceAction(mistake!);
  await demonstrate(page, (action[0].toUpperCase() + action.slice(1)) as 'Jump' | 'Duck' | 'Continue');
  await expect(page.getByTestId('model-version')).toContainText('practised yet');
  await expect(page.getByTestId('examples-count')).toContainText('1');
  await train(page);
  await expect(page.getByTestId('model-version')).toContainText('practised 1 time');
});

test('simpler-view pause preserves physical position and focused buttons keep keyboard shortcuts', async ({ page }) => {
  await page.goto('/');
  await importSave(page, emptySave());
  await expect(page.getByText('Simpler view · same network and physics')).toBeVisible();
  const pip = page.locator('.simple-world svg > g').nth(1);
  await page.getByRole('button', { name: 'Jump', exact: true }).click();
  await page.waitForTimeout(900); // Pause partway through the real two-second recorded movement.
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await pip.getAttribute('transform');
  await page.waitForTimeout(2200); // Longer than an unpaused action: it must not complete.
  await expect(pip).toHaveAttribute('transform', paused!);
  await expect(page.getByRole('button', { name: 'Keep example', exact: true })).toHaveCount(0);
  const pausedX = Number(paused!.match(/translate\(([-\d.]+)/)![1]);
  await page.getByRole('button', { name: 'Keep exploring', exact: true }).click();
  await expect.poll(async () => Number((await pip.getAttribute('transform'))!.match(/translate\(([-\d.]+)/)![1]), { timeout: 600 }).toBeGreaterThan(pausedX);
  await expect(page.getByRole('button', { name: 'Keep example', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Keep example', exact: true }).click();
  await page.getByRole('button', { name: 'Next scene', exact: true }).click();
  await page.keyboard.press('d'); // Focus remains on Next scene; shortcut must still work.
  await expect(page.getByRole('button', { name: 'Duck', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Keep example', exact: true })).toBeEnabled();
});

test('cancelled worker training does not replace model and reset stays untrained', async ({ page }) => {
  await page.goto('/');
  const save = worstCaseSave();
  save.model = createModel();
  save.datasetVersion = 1;
  await importSave(page, save);
  const before = await page.getByTestId('model-version').innerText();
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  await page.getByRole('button', { name: 'Start training', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel training', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start training', exact: true })).toBeEnabled();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200); // A cancelled worker result must not arrive later and apply.
  await expect(page.getByTestId('model-version')).toHaveText(before);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Start a fresh adventure', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, start fresh', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('model-version')).toContainText('practised yet');
  await expect(page.getByTestId('examples-count')).toContainText('0');
});





test('reloading a partial autonomous course does not count it as a completed mission', async ({ page }) => {
  await page.goto('/');
  const save = emptySave();
  save.stage = 2;
  save.unlocked = 2;
  save.examples = starterExamples();
  save.datasetVersion = 1;
  await importSave(page, save);
  await train(page);
  await page.getByRole('button', { name: 'Run Pip', exact: true }).click();
  await expect(page.getByText('The willow arch', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click(); // Pauses after one recorded crossing.
  await expect(page.locator('.saved-status')).toContainText('Saved on this device');
  await page.reload();
  await expect(page.getByTestId('model-version')).toContainText('practised 1 time');
  await expect(page.getByRole('button', { name: 'Next mission', exact: true })).toBeDisabled();
  await run(page);
  await expect(page.getByTestId('run-summary')).toContainText('4 / 4 safe crossings');
  await expect(page.getByRole('button', { name: 'Next mission', exact: true })).toBeEnabled();
});
