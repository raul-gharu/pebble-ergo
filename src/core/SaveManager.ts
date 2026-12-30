import { CONTENT_VERSION, SAVE_SCHEMA_VERSION } from '../config/game';
import { DifficultyId } from '../config/difficulty';
import { CheckpointSnapshot, RunPhase } from '../systems/RunState';

export interface Settings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  reducedMotion: boolean;
  screenShake: boolean;
  quality: 'auto' | 'low' | 'medium' | 'high';
  highContrast: boolean;
  textScale: number;
  touchLayout: 'dpad' | 'joystick';
  touchScale: number;
  touchOpacity: number;
  leftHanded: boolean;
  toggleSlide: boolean;
  showTouchControls: boolean;
}

export interface SavedRun {
  schemaVersion: number;
  contentVersion: number;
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
  collected: string[];
  defeated: string[];
  checkpoints: string[];
  bossHits: number;
  anchorX: number;
  anchorY: number;
  checkpointSnapshot?: CheckpointSnapshot | null;
  savedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SETTINGS_KEY = 'pebble.settings.v1';
export const INTRO_KEY = 'pebble.introSeen.v1';
export const RUN_KEY = 'pebble.run.v1';

export function defaultSettings(): Settings {
  const systemReduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    masterVolume: 0.8,
    musicVolume: 0.7,
    sfxVolume: 0.85,
    muted: false,
    reducedMotion: systemReduced,
    screenShake: !systemReduced,
    quality: 'auto',
    highContrast: false,
    textScale: 1,
    touchLayout: 'dpad',
    touchScale: 1,
    touchOpacity: 0.72,
    leftHanded: false,
    toggleSlide: false,
    showTouchControls: false,
  };
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export class SaveManager {
  private storage: StorageLike | null;
  private warned = false;
  onWarning: ((message: string) => void) | null = null;

  constructor(storage?: StorageLike | null) {
    if (storage !== undefined) this.storage = storage;
    else {
      try {
        this.storage = typeof localStorage !== 'undefined' ? localStorage : null;
        if (this.storage) {
          const probe = '__pebble_probe__';
          this.storage.setItem(probe, '1');
          this.storage.removeItem(probe);
        }
      } catch {
        this.storage = null;
      }
    }
  }

  get available(): boolean {
    return this.storage !== null;
  }

  private warn(message: string): void {
    if (this.warned) return;
    this.warned = true;
    this.onWarning?.(message);
  }

  private read(key: string): unknown {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      this.warn('Saved data could not be read; using defaults.');
      return null;
    }
  }

  private write(key: string, value: unknown): boolean {
    if (!this.storage) {
      this.warn('Browser storage is unavailable; progress will not persist.');
      return false;
    }
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      this.warn('Browser storage is full or blocked; progress will not persist.');
      return false;
    }
  }

  loadSettings(): Settings {
    const base = defaultSettings();
    const raw = this.read(SETTINGS_KEY) as Partial<Settings> | null;
    if (!raw || typeof raw !== 'object') return base;
    return {
      masterVolume: clampNumber(raw.masterVolume, base.masterVolume, 0, 1),
      musicVolume: clampNumber(raw.musicVolume, base.musicVolume, 0, 1),
      sfxVolume: clampNumber(raw.sfxVolume, base.sfxVolume, 0, 1),
      muted: bool(raw.muted, base.muted),
      reducedMotion: bool(raw.reducedMotion, base.reducedMotion),
      screenShake: bool(raw.screenShake, base.screenShake),
      quality: raw.quality === 'low' || raw.quality === 'medium' || raw.quality === 'high' || raw.quality === 'auto'
        ? raw.quality : base.quality,
      highContrast: bool(raw.highContrast, base.highContrast),
      textScale: clampNumber(raw.textScale, base.textScale, 0.85, 1.5),
      touchLayout: raw.touchLayout === 'joystick' ? 'joystick' : 'dpad',
      touchScale: clampNumber(raw.touchScale, base.touchScale, 0.8, 1.4),
      touchOpacity: clampNumber(raw.touchOpacity, base.touchOpacity, 0.3, 1),
      leftHanded: bool(raw.leftHanded, base.leftHanded),
      toggleSlide: bool(raw.toggleSlide, base.toggleSlide),
      showTouchControls: bool(raw.showTouchControls, base.showTouchControls),
    };
  }

  saveSettings(settings: Settings): void {
    this.write(SETTINGS_KEY, settings);
  }

  loadIntroSeen(): boolean {
    return this.read(INTRO_KEY) === true;
  }

  saveIntroSeen(): void {
    this.write(INTRO_KEY, true);
  }

  loadRun(): SavedRun | null {
    const raw = this.read(RUN_KEY) as Partial<SavedRun> | null;
    if (!raw || typeof raw !== 'object') return null;
    if (raw.schemaVersion !== SAVE_SCHEMA_VERSION || raw.contentVersion !== CONTENT_VERSION) return null;
    if (typeof raw.runId !== 'string' || typeof raw.levelId !== 'string') return null;
    if (raw.difficulty !== 'standard' && raw.difficulty !== 'easy') return null;
    if (raw.phase !== 'level' && raw.phase !== 'chase' && raw.phase !== 'boss' && raw.phase !== 'results') return null;
    const numbers = [raw.hearts, raw.lives, raw.score, raw.pebbles, raw.nextLifeAt, raw.elapsedMs, raw.bossHits, raw.anchorX, raw.anchorY];
    if (!numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
    if (!Array.isArray(raw.collected) || !raw.collected.every((id) => typeof id === 'string')) return null;
    if (!Array.isArray(raw.defeated) || !raw.defeated.every((id) => typeof id === 'string')) return null;
    if (!Array.isArray(raw.checkpoints) || !raw.checkpoints.every((id) => typeof id === 'string')) return null;
    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      contentVersion: CONTENT_VERSION,
      runId: raw.runId,
      levelId: raw.levelId,
      difficulty: raw.difficulty,
      phase: raw.phase,
      hearts: Math.max(0, Math.min(10, raw.hearts as number)),
      lives: Math.max(0, Math.min(99, raw.lives as number)),
      score: Math.max(0, raw.score as number),
      pebbles: Math.max(0, raw.pebbles as number),
      nextLifeAt: Math.max(100, raw.nextLifeAt as number),
      elapsedMs: Math.max(0, raw.elapsedMs as number),
      collected: raw.collected as string[],
      defeated: raw.defeated as string[],
      checkpoints: raw.checkpoints as string[],
      bossHits: Math.max(0, Math.min(5, raw.bossHits as number)),
      anchorX: raw.anchorX as number,
      anchorY: raw.anchorY as number,
      checkpointSnapshot: raw.checkpointSnapshot ?? null,
      savedAt: typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) ? raw.savedAt : 0,
    };
  }

  saveRun(run: SavedRun): boolean {
    return this.write(RUN_KEY, run);
  }

  clearRun(): void {
    if (!this.storage) return;
    try {
      this.storage.removeItem(RUN_KEY);
    } catch {
      this.warn('Saved run could not be cleared.');
    }
  }
}
