export type DifficultyId = 'standard' | 'easy';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  maxHearts: number;
  startingLives: number;
  unlimitedLives: boolean;
  checkpointRespawn: boolean;
  invulnerabilitySeconds: number;
  enemyAggression: number;
  tellWindowScale: number;
  projectileSpeedScale: number;
  exposureScale: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    maxHearts: 3,
    startingLives: 5,
    unlimitedLives: false,
    checkpointRespawn: false,
    invulnerabilitySeconds: 2,
    enemyAggression: 1,
    tellWindowScale: 1,
    projectileSpeedScale: 1,
    exposureScale: 1,
  },
  easy: {
    id: 'easy',
    label: 'Easy',
    maxHearts: 5,
    startingLives: 5,
    unlimitedLives: true,
    checkpointRespawn: true,
    invulnerabilitySeconds: 2,
    enemyAggression: 0.65,
    tellWindowScale: 1.45,
    projectileSpeedScale: 0.72,
    exposureScale: 1.5,
  },
};

export function difficultyFor(id: string): DifficultyConfig {
  return DIFFICULTIES[id === 'easy' ? 'easy' : 'standard'];
}
