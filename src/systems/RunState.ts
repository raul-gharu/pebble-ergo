import { DifficultyConfig, DifficultyId, difficultyFor } from '../config/difficulty';
import { SCORING } from '../config/scoring';

export type RunPhase = 'level' | 'chase' | 'boss' | 'results';

export interface CheckpointSnapshot {
  phase: RunPhase;
  hearts: number;
  score: number;
  pebbles: number;
  nextLifeAt: number;
  elapsedMs: number;
  collected: string[];
  defeated: string[];
  checkpoints: string[];
  bossHits: number;
  anchorX: number;
  anchorY: number;
}

export interface RunStateData {
  runId: string;
  levelId: string;
  difficulty: DifficultyId;
  phase: RunPhase;
  hearts: number;
  lives: number;
  score: number;
  pebbles: number;
  nextLifeAt: number;
  elapsedMs: number;
  collected: Set<string>;
  defeated: Set<string>;
  checkpoints: Set<string>;
  invulnerableFor: number;
  bossHits: number;
  bossRewardGiven: boolean;
  checkpointSnapshot: CheckpointSnapshot | null;
}

let runCounter = 0;

export function createRunId(): string {
  runCounter += 1;
  return `run-${Date.now().toString(36)}-${runCounter}`;
}

export class RunState {
  data: RunStateData;
  readonly config: DifficultyConfig;

  constructor(difficulty: DifficultyId, levelId: string) {
    this.config = difficultyFor(difficulty);
    this.data = {
      runId: createRunId(),
      levelId,
      difficulty,
      phase: 'level',
      hearts: this.config.maxHearts,
      lives: this.config.startingLives,
      score: 0,
      pebbles: 0,
      nextLifeAt: SCORING.extraLifeEvery,
      elapsedMs: 0,
      collected: new Set(),
      defeated: new Set(),
      checkpoints: new Set(),
      invulnerableFor: 0,
      bossHits: 0,
      bossRewardGiven: false,
      checkpointSnapshot: null,
    };
  }

  tick(dt: number): void {
    this.data.elapsedMs += dt * 1000;
    this.data.invulnerableFor = Math.max(0, this.data.invulnerableFor - dt);
  }

  get isInvulnerable(): boolean {
    return this.data.invulnerableFor > 0;
  }

  collectGem(id: string): { collected: boolean; extraLife: boolean } {
    if (this.data.collected.has(id)) return { collected: false, extraLife: false };
    this.data.collected.add(id);
    this.data.pebbles += 1;
    this.data.score += SCORING.pebble;
    let extraLife = false;
    if (!this.config.unlimitedLives) {
      while (this.data.pebbles >= this.data.nextLifeAt) {
        this.data.lives += 1;
        this.data.nextLifeAt += SCORING.extraLifeEvery;
        extraLife = true;
      }
    } else {
      while (this.data.pebbles >= this.data.nextLifeAt) this.data.nextLifeAt += SCORING.extraLifeEvery;
    }
    return { collected: true, extraLife };
  }

  defeatEnemy(id: string): boolean {
    if (this.data.defeated.has(id)) return false;
    this.data.defeated.add(id);
    this.data.score += SCORING.enemy;
    return true;
  }

  heal(amount = 1): boolean {
    if (this.data.hearts >= this.config.maxHearts) return false;
    this.data.hearts = Math.min(this.config.maxHearts, this.data.hearts + amount);
    return true;
  }

  /** Returns true when this hit was applied (not blocked by invulnerability). */
  damage(amount = 1): boolean {
    if (this.data.invulnerableFor > 0 || this.data.hearts <= 0) return false;
    this.data.hearts = Math.max(0, this.data.hearts - amount);
    this.data.invulnerableFor = this.config.invulnerabilitySeconds;
    return true;
  }

  activateCheckpoint(id: string, anchorX: number, anchorY: number): boolean {
    if (this.data.checkpoints.has(id)) return false;
    this.data.checkpoints.add(id);
    this.data.hearts = this.config.maxHearts;
    this.data.checkpointSnapshot = this.makeSnapshot(anchorX, anchorY);
    return true;
  }

  registerBossHit(): number {
    this.data.bossHits = Math.min(5, this.data.bossHits + 1);
    return this.data.bossHits;
  }

  awardBossDefeat(): boolean {
    if (this.data.bossRewardGiven) return false;
    this.data.bossRewardGiven = true;
    this.data.score += SCORING.bossDefeat;
    return true;
  }

  /** Capture boss/chase entry for safe resume without granting a checkpoint heal. */
  capturePhaseSnapshot(anchorX: number, anchorY: number): void {
    this.data.checkpointSnapshot = this.makeSnapshot(anchorX, anchorY);
  }

  private makeSnapshot(anchorX: number, anchorY: number): CheckpointSnapshot {
    return {
      phase: this.data.phase,
      hearts: this.data.hearts,
      score: this.data.score,
      pebbles: this.data.pebbles,
      nextLifeAt: this.data.nextLifeAt,
      elapsedMs: this.data.elapsedMs,
      collected: [...this.data.collected],
      defeated: [...this.data.defeated],
      checkpoints: [...this.data.checkpoints],
      bossHits: this.data.bossHits,
      anchorX,
      anchorY,
    };
  }

  /**
   * Handles a life loss. Standard resets the whole attempt but keeps lives;
   * Easy rolls back to the latest checkpoint snapshot (or the start).
   */
  loseLife(): { gameOver: boolean; restartLevel: boolean } {
    if (this.config.unlimitedLives) {
      const snap = this.data.checkpointSnapshot;
      if (snap) this.restoreSnapshot(snap);
      else this.resetAttempt(false);
      this.data.invulnerableFor = this.config.invulnerabilitySeconds;
      return { gameOver: false, restartLevel: true };
    }
    this.data.lives = Math.max(0, this.data.lives - 1);
    if (this.data.lives <= 0) return { gameOver: true, restartLevel: false };
    this.resetAttempt(true);
    return { gameOver: false, restartLevel: true };
  }

  private restoreSnapshot(snap: CheckpointSnapshot): void {
    this.data.phase = snap.phase;
    this.data.hearts = snap.hearts;
    this.data.score = snap.score;
    this.data.pebbles = snap.pebbles;
    this.data.nextLifeAt = snap.nextLifeAt;
    this.data.elapsedMs = snap.elapsedMs;
    this.data.collected = new Set(snap.collected);
    this.data.defeated = new Set(snap.defeated);
    this.data.checkpoints = new Set(snap.checkpoints);
    this.data.bossHits = snap.bossHits;
    this.data.invulnerableFor = this.config.invulnerabilitySeconds;
  }

  private resetAttempt(keepLives: boolean): void {
    const lives = this.data.lives;
    this.data.phase = 'level';
    this.data.hearts = this.config.maxHearts;
    this.data.score = 0;
    this.data.pebbles = 0;
    this.data.nextLifeAt = SCORING.extraLifeEvery;
    this.data.elapsedMs = 0;
    this.data.collected = new Set();
    this.data.defeated = new Set();
    this.data.checkpoints = new Set();
    this.data.checkpointSnapshot = null;
    this.data.bossHits = 0;
    this.data.bossRewardGiven = false;
    this.data.invulnerableFor = this.config.invulnerabilitySeconds;
    if (keepLives) this.data.lives = lives;
  }

  getAnchor(): { x: number; y: number } | null {
    const snap = this.data.checkpointSnapshot;
    return snap ? { x: snap.anchorX, y: snap.anchorY } : null;
  }
}
