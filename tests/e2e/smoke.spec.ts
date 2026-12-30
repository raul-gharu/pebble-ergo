import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const evidence = 'tests/e2e/evidence';
mkdirSync(evidence, { recursive: true });

function trackErrors(page: import('@playwright/test').Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${message.text()} @ ${message.location().url}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

test('title, new game, live gameplay and pause', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => localStorage.setItem('pebble.introSeen.v1', 'true'));
  await page.goto('/');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${evidence}/title.png` });
  const newGame = page.getByRole('button', { name: 'New Game' });
  await expect(newGame).toBeVisible();
  await newGame.click();
  await page.getByRole('button', { name: 'Standard' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: { scene: string } }).__PEBBLE_DEBUG__));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${evidence}/level-start.png` });
  const startX = await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { getState: () => { x: number } } }).__PEBBLE_DEBUG__.getState().x);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2200);
  await page.keyboard.down('Space');
  await page.waitForTimeout(250);
  await page.keyboard.up('Space');
  await page.waitForTimeout(900);
  await page.keyboard.up('ArrowRight');
  const state = await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { getState: () => Record<string, unknown> } }).__PEBBLE_DEBUG__.getState());
  expect(Number(state.x)).toBeGreaterThan(startX + 100);
  expect(Number(state.speed)).toBeGreaterThan(0);
  await page.screenshot({ path: `${evidence}/gameplay.png` });
  console.info('GAMEPLAY_STATE', JSON.stringify(await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { getState: () => Record<string, unknown> } }).__PEBBLE_DEBUG__.getState())));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await page.screenshot({ path: `${evidence}/pause.png` });
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.waitForTimeout(400);
  expect(errors).toEqual([]);
});

test('boss reaches five hits and results', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => localStorage.setItem('pebble.introSeen.v1', 'true'));
  await page.goto('/');
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: { scene: string } }).__PEBBLE_DEBUG__));
  await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { startBoss: () => void } }).__PEBBLE_DEBUG__.startBoss());
  await page.waitForFunction(() => (window as unknown as { __PEBBLE_DEBUG__?: { scene: string } }).__PEBBLE_DEBUG__?.scene === 'boss');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${evidence}/boss.png` });
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { hitBoss: () => void } }).__PEBBLE_DEBUG__.hitBoss());
    await page.waitForTimeout(150);
  }
  const state = await page.evaluate(() => (window as unknown as { __PEBBLE_DEBUG__: { getState: () => { boss: { hits: number; state: string } } } }).__PEBBLE_DEBUG__.getState());
  expect(state.boss.hits).toBe(5);
  expect(state.boss.state).toBe('defeat');
  await page.waitForTimeout(5200);
  await page.screenshot({ path: `${evidence}/results.png` });
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile touch layout and settings', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile emulation runs in Chromium');
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => {
    localStorage.setItem('pebble.introSeen.v1', 'true');
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  });
  await page.goto('/');
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.screenshot({ path: `${evidence}/settings.png` });
  await expect(page.getByText('Keyboard controls')).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByRole('button', { name: 'Standard' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: unknown }).__PEBBLE_DEBUG__));
  await page.waitForTimeout(1000);
  await expect(page.locator('#touch-controls')).toBeVisible();
  await page.screenshot({ path: `${evidence}/mobile.png` });
  expect(errors).toEqual([]);
});