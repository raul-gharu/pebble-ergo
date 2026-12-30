import { expect, test } from '@playwright/test';

interface DebugApi {
  getState: () => { x: number; elapsedMs: number; phase: string };
  kill: () => void;
}

test('death respawn resumes the fixed-step update and keeps a held direction', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pebble.introSeen.v1', 'true'));
  await page.goto('/');
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: DebugApi }).__PEBBLE_DEBUG__));

  await page.keyboard.down('ArrowRight');
  await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: DebugApi }).__PEBBLE_DEBUG__.kill());
  await page.waitForTimeout(1400);
  const first = await page.evaluate(() =>
    (window as unknown as { __PEBBLE_DEBUG__: DebugApi }).__PEBBLE_DEBUG__.getState());
  await page.waitForTimeout(600);
  const second = await page.evaluate(() =>
    (window as unknown as { __PEBBLE_DEBUG__: DebugApi }).__PEBBLE_DEBUG__.getState());
  await page.keyboard.up('ArrowRight');

  expect(first.phase).toBe('level');
  expect(second.elapsedMs).toBeGreaterThan(first.elapsedMs + 300);
  expect(second.x).toBeGreaterThan(first.x + 20);
});