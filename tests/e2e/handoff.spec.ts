import { expect, test } from '@playwright/test';

interface DebugApi {
  scene: string;
  getState: () => { phase: string; x: number; boss?: { hits: number; state: string } };
  setPhase: (phase: 'level' | 'chase' | 'boss') => void;
  spawn: (x: number, y: number) => void;
}

test('chase trigger hands off to the boss scene and writes a safe phase-entry save', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem('pebble.introSeen.v1', 'true'));
  await page.goto('/');
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: DebugApi }).__PEBBLE_DEBUG__));

  // Deterministic fixture: enter the real chase phase a short distance before
  // the boss trigger, then cross it with ordinary movement.
  await page.evaluate(() => {
    const debug = (window as unknown as { __PEBBLE_DEBUG__: DebugApi }).__PEBBLE_DEBUG__;
    debug.setPhase('chase');
    debug.spawn(16320, 575);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(
    () => (window as unknown as { __PEBBLE_DEBUG__?: DebugApi }).__PEBBLE_DEBUG__?.scene === 'boss',
    undefined,
    { timeout: 20_000 },
  );
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(500);

  const bossState = await page.evaluate(() =>
    (window as unknown as { __PEBBLE_DEBUG__: DebugApi }).__PEBBLE_DEBUG__.getState());
  expect(bossState.phase).toBe('boss');
  expect(bossState.boss?.hits).toBe(0);

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('pebble.run.v1') ?? 'null'));
  expect(saved.phase).toBe('boss');
  expect(saved.anchorX).toBe(16050);
  expect(saved.anchorY).toBe(585);
  expect(errors).toEqual([]);
});