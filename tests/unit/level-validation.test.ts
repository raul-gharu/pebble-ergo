import { describe, expect, it } from 'vitest';
import { getLevel } from '../../src/levels/registry';
import { validateLevel } from '../../src/levels/validation';
import { LevelJson } from '../../src/levels/schema';

describe('L01 level data', () => {
  it('validates the shipped Frostfall Coast data', () => {
    expect(validateLevel(getLevel('frostfall-coast').json)).toEqual([]);
  });

  it('rejects broken links and missing content', () => {
    const json = structuredClone(getLevel('frostfall-coast').json) as LevelJson;
    json.surfaces[0].links = [{ from: 'end', to: 'does-not-exist' }];
    json.gems = [];
    json.gemLines = [];
    const errors = validateLevel(json);
    expect(errors.join('\n')).toMatch(/does-not-exist/);
    expect(errors.join('\n')).toMatch(/at least 100/);
  });

  it('expands more than 100 unique collectible ids', () => {
    const level = getLevel('frostfall-coast');
    const ids = new Set(level.gems.map((g) => g.id));
    expect(level.gems.length).toBeGreaterThanOrEqual(100);
    expect(ids.size).toBe(level.gems.length);
  });
});