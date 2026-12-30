import { DifficultyConfig } from '../config/difficulty';

export type EnemyType = 'frostbot' | 'snowhopper' | 'aquabot';
export type EnemyState = 'patrol' | 'warn' | 'attack' | 'recover' | 'defeated';

export interface EnemySnapshot {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  state: EnemyState;
  timer: number;
  defeated: boolean;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Original cartoon mechanical enemy with explicit telegraph/recover windows. */
export class Enemy {
  readonly id: string;
  readonly type: EnemyType;
  readonly homeX: number;
  readonly homeY: number;
  readonly range: number;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  dir: 1 | -1 = -1;
  state: EnemyState = 'patrol';
  timer = 0;
  defeated = false;
  private water: boolean;
  private phase = 0;

  constructor(id: string, type: EnemyType, x: number, y: number, range = 120, water = false) {
    this.id = id;
    this.type = type;
    this.homeX = x;
    this.homeY = y;
    this.x = x;
    this.y = y;
    this.range = range;
    this.water = water;
  }

  snapshot(): EnemySnapshot {
    return {
      id: this.id,
      type: this.type,
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      dir: this.dir,
      state: this.state,
      timer: this.timer,
      defeated: this.defeated,
    };
  }

  bodyRect(): Rect {
    const w = this.type === 'frostbot' ? 30 : this.type === 'snowhopper' ? 24 : 32;
    const h = this.type === 'frostbot' ? 24 : this.type === 'snowhopper' ? 28 : 22;
    return { x: this.x - w / 2, y: this.y - h, width: w, height: h };
  }

  /** Top stomp zone: jumping onto this vulnerable area defeats the enemy. */
  stompRect(): Rect {
    const body = this.bodyRect();
    return { x: body.x + 3, y: body.y - 4, width: body.width - 6, height: 10 };
  }

  /** Dangerous front face during an attack; sides/back remain ordinary body contact. */
  dangerRect(): Rect | null {
    if (this.state !== 'attack') return null;
    const body = this.bodyRect();
    return {
      x: this.dir > 0 ? body.x + body.width - 6 : body.x - 6,
      y: body.y + 2,
      width: 12,
      height: body.height - 4,
    };
  }

  defeat(): boolean {
    if (this.defeated) return false;
    this.defeated = true;
    this.state = 'defeated';
    this.vx = 0;
    this.vy = 0;
    return true;
  }

  update(dt: number, playerX: number, playerY: number, config: DifficultyConfig): void {
    if (this.defeated) return;
    this.timer -= dt;
    this.phase += dt;
    if (this.water && this.type !== 'aquabot') this.vy += 180 * dt;
    const aggression = config.enemyAggression;
    const distance = playerX - this.x;
    const vertical = Math.abs(playerY - this.y);
    if (Math.abs(distance) > 4 && this.state !== 'warn' && this.state !== 'attack') {
      this.dir = distance > 0 ? 1 : -1;
    }

    switch (this.type) {
      case 'frostbot': {
        if (this.state === 'patrol') {
          this.vx = this.dir * 42 * aggression;
          if (Math.abs(distance) < 150 * aggression && vertical < 50) {
            this.state = 'warn';
            this.timer = 0.35 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'warn') {
          this.vx = 0;
          if (this.timer <= 0) {
            this.state = 'attack';
            this.timer = 0.45;
            this.vx = this.dir * 115;
          }
        } else if (this.state === 'attack') {
          this.vx = this.dir * 115;
          if (this.timer <= 0) {
            this.state = 'recover';
            this.timer = 0.8 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'recover') {
          this.vx = 0;
          if (this.timer <= 0) this.state = 'patrol';
        }
        this.x += this.vx * dt;
        if (this.x < this.homeX - this.range) {
          this.x = this.homeX - this.range;
          this.dir = 1;
        }
        if (this.x > this.homeX + this.range) {
          this.x = this.homeX + this.range;
          this.dir = -1;
        }
        break;
      }
      case 'snowhopper': {
        if (this.state === 'patrol') {
          this.vx = this.dir * 30 * aggression;
          if (this.timer <= 0 && Math.abs(distance) < 240 && vertical < 130) {
            this.state = 'warn';
            this.timer = 0.5 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'warn') {
          this.vx = 0;
          if (this.timer <= 0) {
            this.state = 'attack';
            this.timer = 0.75;
            this.vy = -250;
            this.vx = this.dir * 105;
          }
        } else if (this.state === 'attack') {
          this.vy += 720 * dt;
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          if (this.y >= this.homeY) {
            this.y = this.homeY;
            this.vy = 0;
            this.state = 'recover';
            this.timer = 0.7 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'recover') {
          this.vx = 0;
          if (this.timer <= 0) {
            this.state = 'patrol';
            this.timer = 1.1 / aggression;
          }
        }
        if (this.state === 'patrol') this.x += this.vx * dt;
        this.x = Math.max(this.homeX - this.range, Math.min(this.homeX + this.range, this.x));
        break;
      }
      case 'aquabot': {
        if (this.state === 'patrol') {
          this.vy = Math.sin(this.phase * 2.2) * 18;
          this.vx = this.dir * 45 * aggression;
          if (Math.abs(distance) < 220 * aggression && vertical < 90) {
            this.state = 'warn';
            this.timer = 0.55 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'warn') {
          this.vx = 0;
          this.vy = 0;
          if (this.timer <= 0) {
            this.state = 'attack';
            this.timer = 0.55;
            this.vx = this.dir * 185 * config.projectileSpeedScale;
          }
        } else if (this.state === 'attack') {
          if (this.timer <= 0) {
            this.state = 'recover';
            this.timer = 0.9 * config.tellWindowScale;
            this.vx = 0;
          }
        } else if (this.state === 'recover') {
          if (this.timer <= 0) this.state = 'patrol';
        }
        this.x += this.vx * dt;
        this.y = this.homeY + Math.sin(this.phase * 2.2) * 10;
        if (this.x < this.homeX - this.range) this.dir = 1;
        if (this.x > this.homeX + this.range) this.dir = -1;
        this.x = Math.max(this.homeX - this.range, Math.min(this.homeX + this.range, this.x));
        break;
      }
    }
  }
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
