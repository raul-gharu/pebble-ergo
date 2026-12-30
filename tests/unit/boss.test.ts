import { describe, expect, it } from 'vitest';
import { Boss } from '../../src/entities/Boss';
import { DIFFICULTIES } from '../../src/config/difficulty';
import { Rect } from '../../src/entities/Enemy';

function beginRecover(boss: Boss): void {
  (boss as unknown as { beginRecover: () => void }).beginRecover();
}

describe('B02 boss combat', () => {
  it('rejects hits outside recovery and non-attack contact', () => {
    const boss = new Boss(DIFFICULTIES.standard);
    const rect: Rect = boss.weakRect();
    expect(boss.tryHit(rect, true)).toBe(false);
    boss.state = 'recover';
    boss.timer = 99;
    expect(boss.tryHit(rect, false)).toBe(false);
    expect(boss.hits).toBe(0);
  });

  it('allows exactly one registered hit per vulnerability window', () => {
    const boss = new Boss(DIFFICULTIES.standard);
    beginRecover(boss);
    const rect: Rect = boss.weakRect();
    expect(boss.tryHit(rect, true)).toBe(true);
    expect(boss.tryHit(rect, true)).toBe(false);
    expect(boss.hits).toBe(1);
    beginRecover(boss);
    expect(boss.tryHit(rect, true)).toBe(true);
    expect(boss.hits).toBe(2);
  });

  it('takes exactly five hits to defeat in Standard and Easy', () => {
    for (const config of [DIFFICULTIES.standard, DIFFICULTIES.easy]) {
      const boss = new Boss(config);
      for (let i = 0; i < 5; i++) {
        beginRecover(boss);
        expect(boss.tryHit(boss.weakRect(), true)).toBe(true);
      }
      expect(boss.hits).toBe(5);
      expect(boss.defeated).toBe(true);
      beginRecover(boss);
      expect(boss.tryHit(boss.weakRect(), true)).toBe(false);
    }
  });

  it('clears projectiles on the fifth hit and disables further hits', () => {
    const boss = new Boss(DIFFICULTIES.standard);
    boss.projectiles.push({ id: 1, x: 0, y: 0, vx: 0, vy: 0, radius: 5, life: 2, kind: 'snowball' });
    for (let i = 0; i < 5; i++) {
      beginRecover(boss);
      boss.tryHit(boss.weakRect(), true);
    }
    expect(boss.projectiles).toHaveLength(0);
    expect(boss.tryHit(boss.weakRect(), true)).toBe(false);
  });
});
