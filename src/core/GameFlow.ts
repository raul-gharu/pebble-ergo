import Phaser from 'phaser';
import { CONTENT_VERSION, SAVE_SCHEMA_VERSION } from '../config/game';
import { DifficultyId } from '../config/difficulty';
import { CheckpointSnapshot, RunState } from '../systems/RunState';
import { SavedRun } from './SaveManager';
import { GameServices } from '../ui/SettingsPanel';

export function services(scene: Phaser.Scene): GameServices {
  return scene.registry.get('services') as GameServices;
}

export function setServices(scene: Phaser.Scene, value: GameServices): void {
  scene.registry.set('services', value);
}

export function currentRun(scene: Phaser.Scene): RunState | null {
  return (scene.registry.get('run') as RunState | undefined) ?? null;
}

export function setRun(scene: Phaser.Scene, run: RunState | null): void {
  scene.registry.set('run', run);
}

export function newRun(scene: Phaser.Scene, difficulty: DifficultyId): RunState {
  const run = new RunState(difficulty, 'frostfall-coast');
  setRun(scene, run);
  services(scene).save.clearRun();
  return run;
}

export function restoreRun(saved: SavedRun): RunState {
  const run = new RunState(saved.difficulty, saved.levelId);
  run.data.runId = saved.runId;
  run.data.phase = saved.phase;
  run.data.hearts = saved.hearts;
  run.data.lives = saved.lives;
  run.data.score = saved.score;
  run.data.pebbles = saved.pebbles;
  run.data.nextLifeAt = saved.nextLifeAt;
  run.data.elapsedMs = saved.elapsedMs;
  run.data.collected = new Set(saved.collected);
  run.data.defeated = new Set(saved.defeated);
  run.data.checkpoints = new Set(saved.checkpoints);
  run.data.bossHits = saved.bossHits;
  run.data.checkpointSnapshot = saved.checkpointSnapshot ?? null;
  return run;
}

export function toSavedRun(run: RunState, anchorX: number, anchorY: number): SavedRun {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    runId: run.data.runId,
    levelId: run.data.levelId,
    difficulty: run.data.difficulty,
    phase: run.data.phase,
    hearts: run.data.hearts,
    lives: run.data.lives,
    score: run.data.score,
    pebbles: run.data.pebbles,
    nextLifeAt: run.data.nextLifeAt,
    elapsedMs: run.data.elapsedMs,
    collected: [...run.data.collected],
    defeated: [...run.data.defeated],
    checkpoints: [...run.data.checkpoints],
    bossHits: run.data.bossHits,
    anchorX,
    anchorY,
    checkpointSnapshot: run.data.checkpointSnapshot,
    savedAt: Date.now(),
  };
}

export function saveSafeProgress(scene: Phaser.Scene, run: RunState, anchorX: number, anchorY: number): boolean {
  return services(scene).save.saveRun(toSavedRun(run, anchorX, anchorY));
}

export function clearSavedRun(scene: Phaser.Scene): void {
  services(scene).save.clearRun();
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function formatLives(run: RunState): string {
  return run.config.unlimitedLives ? '∞' : String(run.data.lives);
}

export function snapshotAnchor(run: RunState): CheckpointSnapshot | null {
  return run.data.checkpointSnapshot;
}
