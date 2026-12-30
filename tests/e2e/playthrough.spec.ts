import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const evidence = 'tests/e2e/evidence';
mkdirSync(evidence, { recursive: true });

test('ordinary keyboard playthrough attempt', async ({ page }) => {
  test.setTimeout(270_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('pebble.introSeen.v1', 'true'));
  await page.goto('/');
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'New Game' }).click();
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.waitForFunction(() => Boolean((window as unknown as { __PEBBLE_DEBUG__?: unknown }).__PEBBLE_DEBUG__));
  await page.keyboard.down('ArrowRight');
  const samples: Record<string, unknown>[] = [];
  const start = Date.now();
  let jumps = 0;
  // Allow enough time for the ordinary input route to reach the boss trigger.
  while (Date.now() - start < 185_000) {
    await page.waitForTimeout(900);
    // Hold long enough to exercise full-height variable jumps over harbour blocks.
    await page.keyboard.down('Space');
    await page.waitForTimeout(200);
    await page.keyboard.up('Space');
    jumps += 1;
    if (jumps % 6 === 0) {
      await page.keyboard.down('ShiftLeft');
      await page.waitForTimeout(180);
      await page.keyboard.up('ShiftLeft');
    }
    const state = await page.evaluate(() => (window as unknown as {
      __PEBBLE_DEBUG__: { getState: () => Record<string, unknown> };
    }).__PEBBLE_DEBUG__.getState());
    samples.push({ t: Math.round((Date.now() - start) / 1000), ...state });
    if (state.phase === 'boss') break;
  }
  await page.keyboard.up('ArrowRight');
  writeFileSync(`${evidence}/playthrough-samples.json`, JSON.stringify(samples, null, 2));
  await page.screenshot({ path: `${evidence}/playthrough-end.png` });
  const last = samples[samples.length - 1];
  console.info('PLAYTHROUGH', JSON.stringify(last));
  console.info('PHASE_REACHED', last?.phase, 'X', last?.x, 'TIME', last?.t);
  expect(errors).toEqual([]);
  expect(Number(last?.x)).toBeGreaterThan(3000);
  // The ordinary route must progress through the harbour chase into the boss.
  expect(last?.phase).toBe('boss');
});