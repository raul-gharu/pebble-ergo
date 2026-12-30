import { DifficultyConfig } from '../config/difficulty';
import { Rect, rectsOverlap } from './Enemy';

export type BossState = 'entrance' | 'tell' | 'attack' | 'recover' | 'hurt' | 'defeat';
export type BossAttack = 'sweep' | 'snowball' | 'drill';

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  kind: 'snowball' | 'shockwave';
}

export interface BossSnapshot {
  state: BossState;
  attack: BossAttack;
  x: number;
  y: number;
  hits: number;
  timer: number;
  vulnerable: boolean;
  projectiles: Projectile[];
  defeated: boolean;
}

/** Captain Blubber's ice-drilling hovercraft. Exactly five valid hits in both modes. */
export class Boss {
  x = 16400;
  y = 560;
  vx = 0;
  vy = 0;
  state: BossState = 'entrance';
  attack: BossAttack = 'sweep';
  timer = 1.8;
  hits = 0;
  facing: 1 | -1 = -1;
  projectiles: Projectile[] = [];
  private nextProjectileId = 1;
  private patternIndex = 0;
  private hitRegisteredThisWindow = false;
  private attackStep = 0;
  private defeatedTimer = 0;
  readonly arena = { left: 15860, right: 16940, floor: 640 };

  constructor(private config: DifficultyConfig) {}

  get vulnerable(): boolean {
    return this.state === 'recover';
  }

  get defeated(): boolean {
    return this.state === 'defeat';
  }

  snapshot(): BossSnapshot {
    return {
      state: this.state,
      attack: this.attack,
      x: this.x,
      y: this.y,
      hits: this.hits,
      timer: this.timer,
      vulnerable: this.vulnerable,
      projectiles: this.projectiles.map((p) => ({ ...p })),
      defeated: this.defeated,
    };
  }

  weakRect(): Rect {
    return { x: this.x - 26, y: this.y - 62, width: 52, height: 56 };
  }

  bodyRect(): Rect {
    return { x: this.x - 58, y: this.y - 50, width: 116, height: 58 };
  }

  /** Register a valid player attack. Returns true only once per vulnerability window. */
  tryHit(playerRect: Rect, validAttack: boolean): boolean {
    if (this.state !== 'recover' || this.hitRegisteredThisWindow || !validAttack) return false;
    if (!rectsOverlap(playerRect, this.weakRect())) return false;
    this.hitRegisteredThisWindow = true;
    this.hits += 1;
    this.state = this.hits >= 5 ? 'defeat' : 'hurt';
    this.timer = this.state === 'defeat' ? 2.8 : 0.42;
    this.vx = 0;
    this.vy = 0;
    if (this.state === 'defeat') {
      this.projectiles = [];
      this.defeatedTimer = 2.8;
    }
    return true;
  }

  update(dt: number, playerX: number, _playerY: number): void {
    this.timer -= dt;
    if (this.state === 'defeat') {
      this.defeatedTimer -= dt;
      this.y += 24 * dt;
      return;
    }
    this.facing = playerX < this.x ? -1 : 1;
    this.updateProjectiles(dt);

    if (this.state === 'entrance') {
      this.x = 16400;
      this.y = 560 + Math.sin(this.timer * 3) * 6;
      if (this.timer <= 0) this.beginTell();
      return;
    }
    if (this.state === 'hurt') {
      this.x += Math.sin(this.timer * 60) * 1.5;
      if (this.timer <= 0) this.beginTell();
      return;
    }
    if (this.state === 'tell') {
      if (this.timer <= 0) this.beginAttack();
      return;
    }
    if (this.state === 'recover') {
      this.x += (16400 - this.x) * Math.min(1, dt * 2);
      this.y += (560 - this.y) * Math.min(1, dt * 2);
      if (this.timer <= 0) this.beginTell();
      return;
    }
    if (this.state === 'attack') this.updateAttack(dt, playerX);
  }

  private beginTell(): void {
    this.state = 'tell';
    const patterns: BossAttack[] = ['sweep', 'snowball', 'drill'];
    this.attack = patterns[this.patternIndex % patterns.length];
    this.patternIndex += 1;
    const escalation = this.hits >= 4 ? 0.78 : this.hits >= 2 ? 0.9 : 1;
    this.timer = 0.75 * escalation * this.config.tellWindowScale;
  }

  private beginAttack(): void {
    this.state = 'attack';
    this.attackStep = 0;
    if (this.attack === 'sweep') {
      this.timer = 1.1;
      this.vx = this.facing * 260;
    } else if (this.attack === 'snowball') {
      this.timer = 1.5;
      this.vx = 0;
    } else {
      this.timer = 1.25;
      this.vy = -300;
      this.vx = 0;
    }
  }

  private updateAttack(dt: number, playerX: number): void {
    if (this.attack === 'sweep') {
      this.x += this.vx * dt;
      if (this.x < this.arena.left + 80 || this.x > this.arena.right - 80) {
        this.vx *= -1;
        this.x = Math.max(this.arena.left + 80, Math.min(this.arena.right - 80, this.x));
      }
      if (this.timer <= 0) this.beginRecover();
    } else if (this.attack === 'snowball') {
      const interval = 0.32 / this.config.projectileSpeedScale;
      const expected = Math.floor((1.5 - this.timer) / interval);
      if (expected > this.attackStep && this.projectiles.length < 8) {
        this.attackStep = expected;
        const speed = 175 * this.config.projectileSpeedScale;
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: this.x - 40,
          y: this.y - 30,
          vx: -speed,
          vy: -150 - (this.attackStep % 3) * 45,
          radius: 9,
          life: 4,
          kind: 'snowball',
        });
      }
      if (this.timer <= 0) this.beginRecover();
    } else {
      if (this.attackStep === 0) {
        this.y += this.vy * dt;
        this.vy += 500 * dt;
        if (this.vy >= 0) {
          this.attackStep = 1;
          this.x = Math.max(this.arena.left + 120, Math.min(this.arena.right - 120, playerX));
        }
      } else if (this.attackStep === 1) {
        this.y += 420 * dt;
        if (this.y >= 590) {
          this.y = 590;
          this.attackStep = 2;
          this.timer = Math.min(this.timer, 0.35);
          for (const dir of [-1, 1]) {
            this.projectiles.push({
              id: this.nextProjectileId++,
              x: this.x + dir * 50,
              y: 622,
              vx: dir * 210 * this.config.projectileSpeedScale,
              vy: 0,
              radius: 10,
              life: 2.4,
              kind: 'shockwave',
            });
          }
        }
      }
      if (this.timer <= 0 && this.attackStep >= 2) this.beginRecover();
    }
  }

  private beginRecover(): void {
    if (this.state === 'defeat') return;
    this.state = 'recover';
    this.hitRegisteredThisWindow = false;
    const escalation = this.hits >= 4 ? 0.8 : this.hits >= 2 ? 0.9 : 1;
    this.timer = 2.1 * escalation * this.config.exposureScale;
    this.vx = 0;
    this.vy = 0;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'snowball') p.vy += 330 * dt;
    }
    this.projectiles = this.projectiles.filter(
      (p) => p.life > 0 && p.x > this.arena.left - 120 && p.x < this.arena.right + 120 && p.y < 720,
    );
  }

  get defeatCountdown(): number {
    return this.defeatedTimer;
  }
}