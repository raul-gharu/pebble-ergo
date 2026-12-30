import { describe, expect, it } from 'vitest';
import { RunState } from '../../src/systems/RunState';
import { DIFFICULTIES } from '../../src/config/difficulty';
import { SCORING } from '../../src/config/scoring';

describe('G01 damage and healing', () => {
  it('applies one heart, grants two seconds invulnerability and caps healing', () => {
    const run = new RunState('standard', 'level');
    expect(run.data.hearts).toBe(3);
    expect(run.damage()).toBe(true);
    expect(run.data.hearts).toBe(2);
    expect(run.damage()).toBe(false);
    run.tick(1.9);
    expect(run.damage()).toBe(false);
    run.tick(0.11);
    expect(run.damage()).toBe(true);
    expect(run.data.hearts).toBe(1);
    expect(run.heal(5)).toBe(true);
    expect(run.data.hearts).toBe(3);
    expect(run.heal(1)).toBe(false);
  });
});

describe('G02/G03 Standard progression', () => {
  it('starts with three hearts and five lives', () => {
    const run = new RunState('standard', 'level');
    expect(run.config).toEqual(DIFFICULTIES.standard);
    expect(run.data.hearts).toBe(3);
    expect(run.data.lives).toBe(5);
  });

  it('awards 100-point gems once and extra lives at each 100 threshold', () => {
    const run = new RunState('standard', 'level');
    expect(run.collectGem('a')).toEqual({ collected: true, extraLife: false });
    expect(run.collectGem('a')).toEqual({ collected: false, extraLife: false });
    expect(run.data.score).toBe(SCORING.pebble);
    for (let i = 0; i < 98; i++) run.collectGem(`gem-${i}`);
    expect(run.data.pebbles).toBe(99);
    expect(run.collectGem('gem-99')).toEqual({ collected: true, extraLife: true });
    expect(run.data.lives).toBe(6);
    for (let i = 100; i < 199; i++) run.collectGem(`gem-${i}`);
    expect(run.data.pebbles).toBe(199);
    expect(run.collectGem('gem-199')).toEqual({ collected: true, extraLife: true });
    expect(run.data.lives).toBe(7);
    // Re-collecting cannot re-award a threshold.
    expect(run.collectGem('gem-199').extraLife).toBe(false);
    expect(run.data.lives).toBe(7);
  });

  it('Standard death resets score, gems, timer and checkpoints but keeps remaining lives', () => {
    const run = new RunState('standard', 'level');
    run.collectGem('a');
    run.defeatEnemy('e');
    run.data.elapsedMs = 45_000;
    run.activateCheckpoint('cp1', 100, 200);
    run.data.lives = 4;
    const result = run.loseLife();
    expect(result).toEqual({ gameOver: false, restartLevel: true });
    // Death consumes one life; the remaining three are preserved across the reset.
    expect(run.data.lives).toBe(3);
    expect(run.data.score).toBe(0);
    expect(run.data.pebbles).toBe(0);
    expect(run.data.elapsedMs).toBe(0);
    expect(run.data.collected.size).toBe(0);
    expect(run.data.defeated.size).toBe(0);
    expect(run.data.checkpoints.size).toBe(0);
    expect(run.data.phase).toBe('level');
  });

  it('triggers game over when the last life is lost', () => {
    const run = new RunState('standard', 'level');
    run.data.lives = 1;
    expect(run.loseLife()).toEqual({ gameOver: true, restartLevel: false });
    expect(run.data.lives).toBe(0);
  });
});

describe('G04 Easy progression', () => {
  it('starts with five hearts and unlimited lives', () => {
    const run = new RunState('easy', 'level');
    expect(run.data.hearts).toBe(5);
    expect(run.config.unlimitedLives).toBe(true);
  });

  it('does not need extra lives', () => {
    const run = new RunState('easy', 'level');
    for (let i = 0; i < 150; i++) run.collectGem(`g${i}`);
    expect(run.data.lives).toBe(5);
    expect(run.data.pebbles).toBe(150);
  });

  it('restores checkpoint snapshot including score and collection IDs without game over', () => {
    const run = new RunState('easy', 'level');
    run.collectGem('a');
    run.data.score = 500;
    run.data.elapsedMs = 20_000;
    run.activateCheckpoint('cp1', 800, 500);
    run.collectGem('b');
    run.defeatEnemy('e2');
    run.data.score = 900;
    const result = run.loseLife();
    expect(result.gameOver).toBe(false);
    expect(run.data.pebbles).toBe(1);
    expect(run.data.collected.has('a')).toBe(true);
    expect(run.data.collected.has('b')).toBe(false);
    expect(run.data.score).toBe(500);
    expect(run.data.elapsedMs).toBe(20_000);
    expect(run.getAnchor()).toEqual({ x: 800, y: 500 });
  });

  it('restarts from the beginning when no checkpoint exists', () => {
    const run = new RunState('easy', 'level');
    run.collectGem('a');
    run.data.score = 300;
    run.loseLife();
    expect(run.data.pebbles).toBe(0);
    expect(run.data.score).toBe(0);
    expect(run.getAnchor()).toBeNull();
  });
});

describe('boss scoring', () => {
  it('awards the boss defeat bonus once and caps hits at five', () => {
    const run = new RunState('standard', 'level');
    expect(run.registerBossHit()).toBe(1);
    expect(run.registerBossHit()).toBe(2);
    expect(run.registerBossHit()).toBe(3);
    expect(run.registerBossHit()).toBe(4);
    expect(run.registerBossHit()).toBe(5);
    expect(run.registerBossHit()).toBe(5);
    expect(run.awardBossDefeat()).toBe(true);
    expect(run.awardBossDefeat()).toBe(false);
    expect(run.data.score).toBe(SCORING.bossDefeat);
  });
});