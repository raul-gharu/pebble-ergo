import { describe, expect, it } from 'vitest';
import { SaveManager, SavedRun, StorageLike, defaultSettings } from '../../src/core/SaveManager';
import { CONTENT_VERSION, SAVE_SCHEMA_VERSION } from '../../src/config/game';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

function savedRun(partial: Partial<SavedRun> = {}): SavedRun {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    runId: 'run-test',
    levelId: 'frostfall-coast',
    difficulty: 'easy',
    phase: 'level',
    hearts: 5,
    lives: 5,
    score: 1200,
    pebbles: 12,
    nextLifeAt: 100,
    elapsedMs: 42_000,
    collected: ['g1', 'g2'],
    defeated: ['e1'],
    checkpoints: ['checkpoint-1'],
    bossHits: 0,
    anchorX: 8000,
    anchorY: 549,
    checkpointSnapshot: null,
    savedAt: 10,
    ...partial,
  };
}

describe('S01/S02 versioned saves', () => {
  it('round-trips settings, intro flag and safe run data', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    const settings = { ...defaultSettings(), masterVolume: 0.4, highContrast: true };
    save.saveSettings(settings);
    save.saveIntroSeen();
    save.saveRun(savedRun());
    const loaded = new SaveManager(storage);
    expect(loaded.loadSettings().masterVolume).toBe(0.4);
    expect(loaded.loadSettings().highContrast).toBe(true);
    expect(loaded.loadIntroSeen()).toBe(true);
    const run = loaded.loadRun();
    expect(run?.difficulty).toBe('easy');
    expect(run?.anchorX).toBe(8000);
    expect(run?.collected).toEqual(['g1', 'g2']);
  });

  it('rejects corrupt JSON without throwing', () => {
    const storage = new MemoryStorage();
    storage.setItem('pebble.run.v1', '{not json');
    const save = new SaveManager(storage);
    expect(save.loadRun()).toBeNull();
    expect(save.loadSettings()).toEqual(defaultSettings());
  });

  it('rejects incompatible schema/content versions', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    save.saveRun(savedRun({ schemaVersion: 999 }));
    expect(save.loadRun()).toBeNull();
    save.saveRun(savedRun({ contentVersion: 999 }));
    expect(save.loadRun()).toBeNull();
  });

  it('rejects non-finite numbers and invalid difficulties', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    save.saveRun(savedRun({ anchorX: Number.NaN }));
    expect(save.loadRun()).toBeNull();
    save.saveRun(savedRun({ difficulty: 'hard' as 'standard' }));
    expect(save.loadRun()).toBeNull();
  });

  it('clears only the run and retains settings/intro', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    save.saveSettings(defaultSettings());
    save.saveIntroSeen();
    save.saveRun(savedRun());
    save.clearRun();
    expect(save.loadRun()).toBeNull();
    expect(save.loadIntroSeen()).toBe(true);
    expect(save.loadSettings().masterVolume).toBe(defaultSettings().masterVolume);
  });

  it('handles unavailable storage without crashing', () => {
    const save = new SaveManager(null);
    expect(save.available).toBe(false);
    expect(save.loadRun()).toBeNull();
    expect(save.saveRun(savedRun())).toBe(false);
    expect(save.loadSettings()).toEqual(defaultSettings());
  });
});