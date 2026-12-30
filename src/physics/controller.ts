import { PHYSICS, materialFor } from '../config/physics';
import { approach, clamp, dot, isFiniteVec, sign, vec, Vec2 } from './math';
import { Surface, WorldGeometry } from './surfaces';

export interface ActionSnapshot {
  x: number;
  y: number;
  jumpPressed: boolean;
  jumpHeld: boolean;
  jumpReleased: boolean;
  slidePressed: boolean;
  slideHeld: boolean;
  slideReleased: boolean;
}

export const NEUTRAL_INPUT: ActionSnapshot = {
  x: 0,
  y: 0,
  jumpPressed: false,
  jumpHeld: false,
  jumpReleased: false,
  slidePressed: false,
  slideHeld: false,
  slideReleased: false,
};

export interface WaterVolume {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PlayerAction =
  | 'idle'
  | 'run'
  | 'skid'
  | 'slide'
  | 'rise'
  | 'fall'
  | 'dive'
  | 'swim'
  | 'hurt'
  | 'defeat'
  | 'victory';

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'splash'; entering: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'dive' }
  | { type: 'detach' }
  | { type: 'wallHit'; speed: number };

export interface PlayerSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Foot/contact point in world space. */
  footX: number;
  footY: number;
  speed: number;
  grounded: boolean;
  sliding: boolean;
  diving: boolean;
  inWater: boolean;
  waterId: string | null;
  surfaceId: string | null;
  surfaceDistance: number;
  surfaceAngle: number;
  facing: 1 | -1;
  action: PlayerAction;
  radius: number;
  coyote: number;
  jumpBuffer: number;
  controlLock: number;
}

interface SweepHit {
  t: number;
  normal: Vec2;
  surface: Surface;
  along: number;
}

export class PlayerController {
  readonly world: WorldGeometry;
  readonly water: WaterVolume[];
  pos: Vec2;
  vel: Vec2 = vec();
  facing: 1 | -1 = 1;
  grounded = false;
  sliding = false;
  diving = false;
  inWater = false;
  waterId: string | null = null;
  surface: Surface | null = null;
  surfaceDistance = 0;
  groundSpeed = 0;
  radius: number = PHYSICS.standRadius;
  action: PlayerAction = 'idle';
  controlLock = 0;
  coyote = 0;
  jumpBuffer = 0;
  private diveAvailable = true;
  private waitForFreshSlide = false;
  private wasSliding = false;
  private foot: Vec2 = vec();
  private surfaceAngle = 0;
  private events: PlayerEvent[] = [];
  /** Last safe grounded position, used by safe-resume and recovery. */
  safeAnchor: Vec2;

  constructor(world: WorldGeometry, spawn: Vec2, water: WaterVolume[] = []) {
    this.world = world;
    this.water = water;
    this.pos = { x: spawn.x, y: spawn.y };
    this.safeAnchor = { x: spawn.x, y: spawn.y };
  }

  get eventsThisStep(): PlayerEvent[] {
    return this.events;
  }

  resetTo(x: number, y: number): void {
    this.pos = { x, y };
    this.vel = vec();
    this.grounded = false;
    this.surface = null;
    this.groundSpeed = 0;
    this.sliding = false;
    this.diving = false;
    this.inWater = false;
    this.waterId = null;
    this.controlLock = 0;
    this.action = 'idle';
    this.safeAnchor = { x, y };
  }

  applyHit(fromX: number): void {
    this.controlLock = 0.38;
    this.grounded = false;
    this.surface = null;
    this.sliding = false;
    this.diving = false;
    this.vel = { x: (this.pos.x < fromX ? -1 : 1) * 190, y: -230 };
    this.action = 'hurt';
  }

  setDefeated(): void {
    this.action = 'defeat';
    this.controlLock = 99;
    this.vel = { x: 0, y: -160 };
  }

  setVictory(): void {
    this.action = 'victory';
    this.controlLock = 99;
    this.vel = vec();
  }

  snapshot(): PlayerSnapshot {
    return {
      x: this.pos.x,
      y: this.pos.y,
      vx: this.vel.x,
      vy: this.vel.y,
      footX: this.foot.x,
      footY: this.foot.y,
      speed: this.grounded ? this.groundSpeed : Math.hypot(this.vel.x, this.vel.y),
      grounded: this.grounded,
      sliding: this.sliding,
      diving: this.diving,
      inWater: this.inWater,
      waterId: this.waterId,
      surfaceId: this.surface?.id ?? null,
      surfaceDistance: this.surfaceDistance,
      surfaceAngle: this.surfaceAngle,
      facing: this.facing,
      action: this.action,
      radius: this.radius,
      coyote: this.coyote,
      jumpBuffer: this.jumpBuffer,
      controlLock: this.controlLock,
    };
  }

  step(input: ActionSnapshot, dt: number): void {
    this.events = [];
    if (this.action === 'defeat') {
      this.vel.y += PHYSICS.gravity * 0.6 * dt;
      this.pos.y += this.vel.y * dt;
      return;
    }
    if (this.action === 'victory') return;

    this.controlLock = Math.max(0, this.controlLock - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (input.jumpPressed) this.jumpBuffer = PHYSICS.jumpBufferSeconds;
    if (input.jumpReleased && this.vel.y < -40 && !this.inWater) {
      this.vel.y *= PHYSICS.jumpCutFactor;
    }

    const control = this.controlLock > 0 ? { ...input, x: 0, y: 0, jumpPressed: false, slidePressed: false } : input;
    if (control.x !== 0) this.facing = control.x > 0 ? 1 : -1;

    this.updateWaterMembership();

    if (this.inWater) this.stepSwim(control, dt);
    else if (this.grounded) this.stepGround(control, dt);
    else this.stepAir(control, dt);

    if (this.grounded) {
      this.coyote = PHYSICS.coyoteSeconds;
      this.diveAvailable = true;
      this.waitForFreshSlide = false;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
    }

    if (this.sliding && !this.wasSliding) this.events.push({ type: 'slideStart' });
    if (!this.sliding && this.wasSliding) this.events.push({ type: 'slideEnd' });
    this.wasSliding = this.sliding;

    if (!isFiniteVec(this.pos) || !isFiniteVec(this.vel)) {
      // Numerical safety net: return to the last safe anchor, never continue with NaN.
      this.resetTo(this.safeAnchor.x, this.safeAnchor.y);
    }
  }

  private waterAt(x: number, y: number): WaterVolume | null {
    for (const volume of this.water) {
      if (x >= volume.x && x <= volume.x + volume.width && y >= volume.y && y <= volume.y + volume.height) {
        return volume;
      }
    }
    return null;
  }

  private updateWaterMembership(): void {
    const volume = this.waterAt(this.pos.x, this.pos.y);
    if (!this.inWater && volume && this.pos.y > volume.y + 5) {
      this.inWater = true;
      this.waterId = volume.id;
      this.grounded = false;
      this.surface = null;
      this.vel = {
        x: this.vel.x * PHYSICS.waterEntryVxKeep,
        y: this.vel.y * PHYSICS.waterEntryVyKeep,
      };
      this.diving = false;
      this.events.push({ type: 'splash', entering: true });
    } else if (this.inWater) {
      const current = this.water.find((v) => v.id === this.waterId) ?? null;
      const stillInside = current && this.pos.x >= current.x - 6 && this.pos.x <= current.x + current.width + 6 &&
        this.pos.y >= current.y - 10 && this.pos.y <= current.y + current.height + 6;
      if (!stillInside) {
        this.inWater = false;
        this.waterId = null;
        this.events.push({ type: 'splash', entering: false });
      }
    }
  }

  private stepSwim(input: ActionSnapshot, dt: number): void {
    const volume = this.water.find((v) => v.id === this.waterId);
    if (!volume) {
      this.inWater = false;
      return;
    }
    this.grounded = false;
    this.surface = null;
    if (input.jumpPressed && this.pos.y < volume.y + 14) {
      // Surface launch: preserve momentum, no oxygen timer, no mandatory swim boost.
      this.inWater = false;
      this.waterId = null;
      this.vel = {
        x: this.vel.x + input.x * 60,
        y: -PHYSICS.jumpImpulse * PHYSICS.waterExitBoost,
      };
      this.grounded = false;
      this.surface = null;
      this.events.push({ type: 'jump' });
      this.events.push({ type: 'splash', entering: false });
      return;
    }
    const targetX = input.x * PHYSICS.swimSpeed;
    const targetY = input.y * PHYSICS.swimSpeed;
    const accel = PHYSICS.swimAccel * dt;
    this.vel.x = approach(this.vel.x, targetX, accel + Math.abs(this.vel.x) * PHYSICS.swimDrag * dt);
    this.vel.y = approach(this.vel.y, targetY, accel + Math.abs(this.vel.y) * PHYSICS.swimDrag * dt);
    if (input.y === 0) this.vel.y = approach(this.vel.y, 24, PHYSICS.gravity * 0.12 * dt);
    const speed = Math.hypot(this.vel.x, this.vel.y);
    if (speed > PHYSICS.swimSpeed * 1.25) {
      this.vel.x *= (PHYSICS.swimSpeed * 1.25) / speed;
      this.vel.y *= (PHYSICS.swimSpeed * 1.25) / speed;
    }
    this.radius = PHYSICS.standRadius;
    this.sliding = false;
    this.diving = false;
    this.moveAirborne(dt, false);
    if (this.pos.y < volume.y + 2) {
      this.pos.y = volume.y + 2;
      if (this.vel.y < 0) this.vel.y = 0;
    }
    this.action = 'swim';
    this.surfaceAngle = Math.atan2(this.vel.y, Math.abs(this.vel.x) * this.facing);
  }

  private stepGround(input: ActionSnapshot, dt: number): void {
    const surface = this.surface;
    if (!surface) {
      this.grounded = false;
      return;
    }
    const material = materialFor(surface.material);
    const offset = this.world.offsetOf(surface.id);
    void offset;

    const wantsSlide = input.slideHeld &&
      (Math.abs(this.groundSpeed) > PHYSICS.slideMinSpeed || this.sliding);
    if (wantsSlide && !this.sliding) {
      this.sliding = true;
      this.radius = PHYSICS.slideRadius;
    } else if (!wantsSlide && this.sliding) {
      if (this.canStand()) {
        this.sliding = false;
        this.radius = PHYSICS.standRadius;
      }
    }
    // A low ceiling forces the compact profile; never expand into solid geometry.
    if (this.sliding && !this.canStand()) this.radius = PHYSICS.slideRadius;

    let sample = this.sampleSurface(surface, this.surfaceDistance);
    const tangentForce = input.x * (this.sliding ? 90 : PHYSICS.groundAccel * material.traction) * sample.tx;
    const opposing = input.x !== 0 && sign(tangentForce) !== sign(this.groundSpeed) && Math.abs(this.groundSpeed) > 20;
    const speedBeforeInput = this.groundSpeed;
    let inputAcceleration = 0;
    const limit = this.sliding ? PHYSICS.slideMaxSpeed : PHYSICS.runMaxSpeed;
    if (input.x !== 0) {
      if (opposing) inputAcceleration += Math.sign(tangentForce) * PHYSICS.reverseAccel;
      else if (Math.abs(this.groundSpeed) < limit || sign(this.groundSpeed) !== sign(tangentForce)) {
        inputAcceleration += tangentForce;
      }
    }
    const friction = this.sliding ? material.slideDecel : material.rollingDecel;
    const frictionAcceleration = Math.abs(this.groundSpeed) > 0.01 ? -sign(this.groundSpeed) * friction : 0;
    let drivenSpeed = this.groundSpeed + (inputAcceleration + frictionAcceleration) * dt;
    // Cap only the input-driven part; gravity on slopes can still earn overspeed.
    if (input.x !== 0 && !opposing && Math.abs(speedBeforeInput) <= limit && Math.abs(drivenSpeed) > limit &&
      sign(drivenSpeed) === sign(this.groundSpeed || tangentForce)) {
      drivenSpeed = sign(drivenSpeed) * limit;
    }
    this.groundSpeed = drivenSpeed + PHYSICS.gravity * sample.ty * dt;
    if (Math.abs(this.groundSpeed) < 1.5 && input.x === 0 && Math.abs(sample.ty) < 0.05) this.groundSpeed = 0;
    this.groundSpeed = clamp(this.groundSpeed, -PHYSICS.safetySpeedCap, PHYSICS.safetySpeedCap);

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.performJump(sample, input.slideHeld);
      return;
    }

    this.surfaceDistance += this.groundSpeed * dt;
    this.resolveSurfaceBounds();

    if (!this.grounded || !this.surface) return;
    sample = this.sampleSurface(this.surface, this.surfaceDistance);

    // A track can push but not pull. Detach when required contact force becomes tensile.
    const normalForce = this.groundSpeed * this.groundSpeed * sample.curvature - PHYSICS.gravity * sample.ny;
    if (sample.curvature > 0 && normalForce < -PHYSICS.adhesionTolerance) {
      this.vel = { x: sample.tx * this.groundSpeed, y: sample.ty * this.groundSpeed };
      this.pos = {
        x: sample.x + this.world.offsetOf(this.surface.id).x + sample.nx * this.radius,
        y: sample.y + this.world.offsetOf(this.surface.id).y + sample.ny * this.radius,
      };
      this.grounded = false;
      this.surface = null;
      this.sliding = false;
      this.events.push({ type: 'detach' });
      return;
    }

    const footX = sample.x + this.world.offsetOf(this.surface.id).x;
    const footY = sample.y + this.world.offsetOf(this.surface.id).y;
    this.foot = { x: footX, y: footY };
    this.pos = { x: footX + sample.nx * this.radius, y: footY + sample.ny * this.radius };
    this.surfaceAngle = Math.atan2(sample.ty, sample.tx);
    this.vel = { x: sample.tx * this.groundSpeed, y: sample.ty * this.groundSpeed };

    this.resolveGroundedObstacles();

    if (Math.abs(this.groundSpeed) > 140 && input.x !== 0 && sign(input.x) !== sign(this.vel.x)) {
      this.action = 'skid';
    } else if (this.sliding) this.action = 'slide';
    else if (Math.abs(this.groundSpeed) > 12) this.action = 'run';
    else this.action = 'idle';

    if (this.grounded && Math.abs(this.groundSpeed) < PHYSICS.safetySpeedCap && sample.ny < -0.6) {
      this.safeAnchor = { x: this.pos.x, y: this.pos.y - 2 };
    }
  }

  private resolveSurfaceBounds(): void {
    let guard = 0;
    while (this.surface && guard++ < 4) {
      const surface = this.surface;
      if (surface.closed || (this.surfaceDistance >= 0 && this.surfaceDistance <= surface.totalLength)) return;
      const atEnd = this.surfaceDistance > surface.totalLength;
      const overflow = atEnd ? this.surfaceDistance - surface.totalLength : -this.surfaceDistance;
      const next = atEnd ? surface.neighbours.end : surface.neighbours.start;
      if (!next) {
        const endSample = this.sampleSurface(surface, atEnd ? surface.totalLength : 0);
        this.vel = { x: endSample.tx * this.groundSpeed, y: endSample.ty * this.groundSpeed };
        this.pos = {
          x: endSample.x + this.world.offsetOf(surface.id).x + endSample.nx * this.radius,
          y: endSample.y + this.world.offsetOf(surface.id).y + endSample.ny * this.radius,
        };
        this.grounded = false;
        this.surface = null;
        this.sliding = false;
        return;
      }
      const currentEnd = surface.endPoint(atEnd ? 'end' : 'start');
      const nextStart = next.endPoint('start');
      const useStart = Math.hypot(currentEnd.x - nextStart.x, currentEnd.y - nextStart.y) < 1.5;
      this.surface = next;
      this.surfaceDistance = useStart ? overflow : next.totalLength - overflow;
    }
  }

  private resolveGroundedObstacles(): void {
    if (!this.surface) return;
    const nearby = this.world.nearby(this.pos.x, this.pos.y, this.radius + 24);
    const nextSurfaces = this.surface.neighbours;
    for (const other of nearby) {
      if (other === this.surface || other === nextSurfaces.start || other === nextSurfaces.end) continue;
      if (!other.collide || other.oneWay) continue;
      const offset = this.world.offsetOf(other.id);
      for (let i = 0; i < other.points.length - (other.closed ? 0 : 1); i++) {
        const a = { x: other.points[i].x + offset.x, y: other.points[i].y + offset.y };
        const b = {
          x: other.points[(i + 1) % other.points.length].x + offset.x,
          y: other.points[(i + 1) % other.points.length].y + offset.y,
        };
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const lenSq = abx * abx + aby * aby;
        const t = lenSq > 0 ? clamp(((this.pos.x - a.x) * abx + (this.pos.y - a.y) * aby) / lenSq, 0, 1) : 0;
        const qx = a.x + abx * t;
        const qy = a.y + aby * t;
        const dx = this.pos.x - qx;
        const dy = this.pos.y - qy;
        const distance = Math.hypot(dx, dy);
        const n = other.normals[i];
        if (dx * n.x + dy * n.y < -0.5) continue;
        if (distance >= this.radius - PHYSICS.contactSlop) continue;
        const nx = distance > 1e-6 ? dx / distance : n.x;
        const ny = distance > 1e-6 ? dy / distance : n.y;
        const push = this.radius - distance + 0.05;
        this.pos.x += nx * push;
        this.pos.y += ny * push;
        if (ny > -0.35) {
          if (Math.abs(this.groundSpeed) > 80) this.events.push({ type: 'wallHit', speed: Math.abs(this.groundSpeed) });
          this.groundSpeed *= 0.25;
        }
      }
    }
  }

  private performJump(sample: { tx: number; ty: number; nx: number; ny: number }, slideHeld: boolean): void {
    const jumpSpeed = this.grounded ? this.groundSpeed : 0;
    this.vel = {
      x: sample.tx * jumpSpeed + sample.nx * PHYSICS.jumpImpulse,
      y: sample.ty * jumpSpeed + sample.ny * PHYSICS.jumpImpulse,
    };
    this.pos.x += sample.nx * 2;
    this.pos.y += sample.ny * 2;
    this.grounded = false;
    this.surface = null;
    this.sliding = false;
    this.diving = false;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.diveAvailable = true;
    // Holding slide through take-off must not cause an accidental dive.
    this.waitForFreshSlide = slideHeld;
    this.radius = PHYSICS.standRadius;
    this.events.push({ type: 'jump' });
  }

  private stepAir(input: ActionSnapshot, dt: number): void {
    if (input.slidePressed && !this.waitForFreshSlide && !this.diving) {
      // A fresh slide press while airborne performs the single diagonal dive.
      this.diveAvailable = true;
    }
    if (input.slideReleased) this.waitForFreshSlide = false;
    if (this.diveAvailable && this.diving === false && input.slidePressed && !this.waitForFreshSlide) {
      this.performDive();
    }

    if (input.x !== 0) {
      const accel = input.x * PHYSICS.airAccel * dt;
      if (Math.abs(this.vel.x) < PHYSICS.runMaxSpeed || sign(this.vel.x) !== sign(accel)) {
        this.vel.x += accel;
      }
    }
    const gravityScale = this.diving ? PHYSICS.diveGravityScale : 1;
    this.vel.y += PHYSICS.gravity * gravityScale * dt;
    const speed = Math.hypot(this.vel.x, this.vel.y);
    if (speed > PHYSICS.safetySpeedCap) {
      this.vel.x *= PHYSICS.safetySpeedCap / speed;
      this.vel.y *= PHYSICS.safetySpeedCap / speed;
    }

    this.moveAirborne(dt, true);

    if (this.grounded) return;
    if (this.diving) this.action = 'dive';
    else this.action = this.vel.y < 0 ? 'rise' : 'fall';
    this.surfaceAngle = 0;
  }

  private performDive(): void {
    this.diving = true;
    this.diveAvailable = false;
    this.vel.x += this.facing * PHYSICS.diveForwardImpulse;
    this.vel.y += PHYSICS.diveDownImpulse;
    const speed = Math.hypot(this.vel.x, this.vel.y);
    if (speed > PHYSICS.diveResultantCap) {
      this.vel.x *= PHYSICS.diveResultantCap / speed;
      this.vel.y *= PHYSICS.diveResultantCap / speed;
    }
    this.events.push({ type: 'dive' });
  }

  private moveAirborne(dt: number, allowLanding: boolean): void {
    let remaining = dt;
    for (let iteration = 0; iteration < PHYSICS.maxCollisionIterations && remaining > 1e-6; iteration++) {
      const delta = { x: this.vel.x * remaining, y: this.vel.y * remaining };
      const hit = this.sweep(this.pos, delta, this.radius);
      if (!hit) {
        this.pos.x += delta.x;
        this.pos.y += delta.y;
        break;
      }
      this.pos.x += delta.x * hit.t;
      this.pos.y += delta.y * hit.t;
      this.pos.x += hit.normal.x * 0.02;
      this.pos.y += hit.normal.y * 0.02;
      const into = dot(this.vel, hit.normal);
      if (allowLanding && hit.surface.ground && hit.normal.y < -0.28 && into <= 0) {
        this.landOn(hit.surface, hit.along, hit.normal, -into);
        return;
      }
      if (into < 0) {
        this.vel.x -= hit.normal.x * into;
        this.vel.y -= hit.normal.y * into;
      }
      remaining *= 1 - hit.t;
      if (hit.t < 1e-5) remaining *= 0.5;
    }
    this.recoverPenetration();
  }

  private landOn(surface: Surface, along: number, normal: Vec2, impact: number): void {
    const sample = this.sampleSurface(surface, along);
    const offset = this.world.offsetOf(surface.id);
    this.surface = surface;
    this.surfaceDistance = along;
    this.groundSpeed = this.vel.x * sample.tx + this.vel.y * sample.ty;
    this.grounded = true;
    this.diving = false;
    this.foot = { x: sample.x + offset.x, y: sample.y + offset.y };
    this.pos = {
      x: this.foot.x + normal.x * this.radius,
      y: this.foot.y + normal.y * this.radius,
    };
    this.vel = { x: sample.tx * this.groundSpeed, y: sample.ty * this.groundSpeed };
    this.surfaceAngle = Math.atan2(sample.ty, sample.tx);
    this.radius = PHYSICS.standRadius;
    this.sliding = false;
    if (this.action === 'dive' && Math.abs(this.groundSpeed) > PHYSICS.slideMinSpeed) {
      this.sliding = true;
      this.radius = PHYSICS.slideRadius;
    }
    this.events.push({ type: 'land', impact });
    if (normal.y < -0.6) this.safeAnchor = { x: this.pos.x, y: this.pos.y - 2 };
  }

  private recoverPenetration(): void {
    for (let i = 0; i < 3; i++) {
      const hit = this.world.queryContact(this.pos.x, this.pos.y, this.radius + 1, true);
      if (!hit || hit.distance >= this.radius - PHYSICS.contactSlop) return;
      const push = this.radius - hit.distance + 0.02;
      this.pos.x += hit.normal.x * push;
      this.pos.y += hit.normal.y * push;
      const into = dot(this.vel, hit.normal);
      if (into < 0) {
        this.vel.x -= hit.normal.x * into;
        this.vel.y -= hit.normal.y * into;
      }
    }
  }

  private canStand(): boolean {
    const headY = this.foot.y - PHYSICS.standClearance;
    const hit = this.world.queryContact(this.foot.x, headY, PHYSICS.standRadius - 2, false);
    return !hit || hit.distance > PHYSICS.standRadius - 2 - PHYSICS.contactSlop;
  }

  private sampleSurface(surface: Surface, distance: number): { x: number; y: number; tx: number; ty: number; nx: number; ny: number; curvature: number } {
    return surface.sample(distance);
  }

  private sweep(origin: Vec2, delta: Vec2, radius: number): SweepHit | null {
    let best: SweepHit | null = null;
    const reach = Math.hypot(delta.x, delta.y) + radius + 32;
    const midX = origin.x + delta.x / 2;
    const midY = origin.y + delta.y / 2;
    for (const surface of this.world.nearby(midX, midY, reach)) {
      if (!surface.collide) continue;
      const offset = this.world.offsetOf(surface.id);
      for (let i = 0; i < surface.points.length - (surface.closed ? 0 : 1); i++) {
        const a = {
          x: surface.points[i].x + offset.x,
          y: surface.points[i].y + offset.y,
        };
        const b = {
          x: surface.points[(i + 1) % surface.points.length].x + offset.x,
          y: surface.points[(i + 1) % surface.points.length].y + offset.y,
        };
        const n = surface.normals[i];
        const h0 = (origin.x - a.x) * n.x + (origin.y - a.y) * n.y;
        if (h0 < -1) continue; // behind a one-sided surface
        const dn = delta.x * n.x + delta.y * n.y;
        if (dn < 0 && h0 > -1) {
          const t = h0 > radius ? (h0 - radius) / -dn : 0;
          if (t >= 0 && t <= 1) {
            const px = origin.x + delta.x * t - n.x * radius;
            const py = origin.y + delta.y * t - n.y * radius;
            const along = (px - a.x) * (b.x - a.x) + (py - a.y) * (b.y - a.y);
            const lenSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
            if (along >= 0 && along <= lenSq && (!best || t < best.t)) {
              const localT = lenSq > 0 ? along / lenSq : 0;
              best = {
                t,
                normal: n,
                surface,
                along: surface.cumulative[i] + localT * surface.lengths[i],
              };
            }
          }
        }
        for (const endpoint of [a, b]) {
          const rx = origin.x - endpoint.x;
          const ry = origin.y - endpoint.y;
          const qa = delta.x * delta.x + delta.y * delta.y;
          if (qa < 1e-9) continue;
          const qb = 2 * (rx * delta.x + ry * delta.y);
          const qc = rx * rx + ry * ry - radius * radius;
          const disc = qb * qb - 4 * qa * qc;
          if (disc < 0) continue;
          const t = (-qb - Math.sqrt(disc)) / (2 * qa);
          if (t < 0 || t > 1 || (best && t >= best.t)) continue;
          const cx = origin.x + delta.x * t - endpoint.x;
          const cy = origin.y + delta.y * t - endpoint.y;
          const len = Math.hypot(cx, cy) || 1;
          const normal = { x: cx / len, y: cy / len };
          if (normal.x * n.x + normal.y * n.y < -0.1) continue;
          best = {
            t,
            normal,
            surface,
            along: surface.cumulative[i] + (endpoint === b ? surface.lengths[i] : 0),
          };
        }
      }
    }
    return best;
  }
}

export function surfaceAngleFor(snapshot: PlayerSnapshot): number {
  return snapshot.grounded ? snapshot.surfaceAngle : 0;
}

export function waterVolumeContains(volume: WaterVolume, x: number, y: number): boolean {
  return x >= volume.x && x <= volume.x + volume.width && y >= volume.y && y <= volume.y + volume.height;
}

export function clampToWorld(value: number, min: number, max: number): number {
  return clamp(value, min, max);
}
