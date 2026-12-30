import { CONTENT_VERSION } from '../config/game';
import levelJson from './frostfall-coast/level.json';
import { LevelJson } from './schema';
import { ExpandedLevel, expandLevel } from './loader';

const LEVELS: Record<string, LevelJson> = {
  'frostfall-coast': levelJson as LevelJson,
};

export function levelIds(): string[] {
  return Object.keys(LEVELS);
}

export function getLevel(id: string): ExpandedLevel {
  const json = LEVELS[id];
  if (!json) throw new Error(`Unknown level ${id}`);
  return expandLevel(json);
}

export function levelMusic(id: string): string {
  return getLevel(id).json.musicId;
}

export function contentVersion(): number {
  return CONTENT_VERSION;
}
