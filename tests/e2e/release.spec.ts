import { test, expect } from '@playwright/test';
import { worstCaseSave } from './fixtures';

test('a fresh player can teach through seven chapters without importing examples', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  async function demonstrate(action: string) {
    await click(action);
    await expect(page.getByRole('button', { name: 'Keep example', exact: true })).toBeEnabled();
    await click('Keep example');
  }
  async function train() {
    const before = await page.getByTestId('model-version').innerText();
    await click('Train Pip');
    await click('Train now');
    await expect(page.getByTestId('model-version')).not.toHaveText(before);
    await page.keyboard.press('Escape');
  }
  async function run(safe?: string) {
    await click('Run Pip');
    await expect(page.getByTestId('run-summary')).toBeVisible({ timeout: 25_000 });
    if (safe) await expect(page.getByTestId('run-summary')).toContainText(safe);
  }
  async function teachCourse(actions: string[]) {
    for (const action of actions) {
      await demonstrate(action);
      await click('Next scene');
    }
    await train();
  }
  await page.goto('/');
  await demonstrate('Jump');
  await click('Next mission');
  await click('Next scene');
  for (const action of ['Duck', 'Continue', 'Jump']) {
    await demonstrate(action);
    await click('Next scene');
  }
  await click('Next mission');
  await train();
  await run('4 / 4 safe crossings');
  await click('Next mission');
  await run();
  await click('Next scene');
  await teachCourse(['Jump', 'Jump', 'Duck']);
  await run('3 / 3 safe crossings');
  await click('Next mission');
  await run('2 / 3 safe crossings');
  await click('Rewind');
  await expect(page.getByRole('dialog')).toContainText('Replaying changes no connections.');
  await page.keyboard.press('Escape');
  await click('Next scene');
  await teachCourse(['Duck', 'Jump', 'Jump']);
  await run('3 / 3 safe crossings');
  await click('Rewind');
  await page.keyboard.press('Escape');
  await click('Next mission');
  await teachCourse(['Jump', 'Duck', 'Continue']);
  await click('Change beacon');
  await page.keyboard.press('Escape');
  await run('3 / 3 safe crossings');
  await click('Next mission');
  await run('4 / 4 safe crossings');
  await expect(page.getByTestId('stage-title')).toHaveText('Look how far you’ve come.');
  await expect(page.getByTestId('examples-count')).toHaveText('13');
  await expect(page.locator('.saved-status')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.getByTestId('stage-title')).toHaveText('Look how far you’ve come.');
  expect(errors).toEqual([]);
});

test('deleting the last example on page two returns to the remaining examples', async ({ page }) => {
  const save = worstCaseSave();
  save.examples = save.examples.slice(0, 101);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import progress', { exact: true }).setInputFiles({ name: 'paging.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) });
  await expect(page.getByRole('dialog')).toContainText('Progress imported and checked.');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  await page.getByRole('button', { name: 'Next 100', exact: true }).click();
  await expect(page.locator('.example-row')).toHaveCount(1);
  await page.getByRole('button', { name: /^Remove / }).click();
  await expect(page.locator('.example-row')).toHaveCount(100);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toHaveText('100');
});

test('the visible starter pack respects notebook capacity and leaves progress exportable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import progress', { exact: true }).setInputFiles({ name: 'full.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(worstCaseSave())) });
  await expect(page.getByRole('dialog')).toContainText('Progress imported and checked.');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Pip’s notebook/ }).click();
  await page.getByText('Need a helping hand?', { exact: true }).click();
  const add = page.getByRole('button', { name: 'Add 4 visible examples', exact: true });
  await expect(add).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('Remove 4 to make room');
  const remove = page.getByRole('button', { name: /^Remove / });
  for (let i = 0; i < 4; i++) await remove.first().click();
  await expect(add).toBeEnabled();
  await add.click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('examples-count')).toHaveText('1000');
  await expect(page.locator('.saved-status')).toHaveText('Saved on this device');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('sidekick-academy-progress.json');
  await page.reload();
  await expect(page.getByTestId('examples-count')).toHaveText('1000');
});
