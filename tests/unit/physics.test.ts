import { describe, expect, it } from 'vitest';
import { PlayerController, ActionSnapshot, NEUTRAL_INPUT, WaterVolume } from '../../src/physics/controller';
import { SurfaceDef, WorldGeometry } from '../../src/physics/surfaces';
import { loopPoints } from '../../src/levels/loader';
import { PHYSICS } from '../../src/config/physics';

function input(partial: Partial<ActionSnapshot>): ActionSnapshot {
  return { ...NEUTRAL_INPUT, ...partial };
}

function flat(id = 'flat', x2 = 6000, material: 'snow' | 'ice' = 'snow'): SurfaceDef {
  return { id, points: [{ x: 0, y: 500 }, { x: x2, y: 500 }], material, branch: 'main' };
}

function settled(controller: PlayerController): void {
  for (let i = 0; i < 20; i++) controller.step(NEUTRAL_INPUT, 1 / 60);
}

describe('P01 flat movement and materials', () => {
  it('accelerates gradually and never exceeds the normal run cap without earned speed', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    settled(controller);
    const speeds: number[] = [];
    for (let i = 0; i < 180; i++) {
      controller.step(input({ x: 1 }), 1 / 60);
      speeds.push(controller.snapshot().speed);
    }
    expect(speeds[0]).toBeGreaterThan(0);
    expect(speeds[0]).toBeLessThan(30);
    expect(Math.max(...speeds)).toBeLessThanOrEqual(PHYSICS.runMaxSpeed + 1);
    expect(speeds[179]).toBeGreaterThan(340);
  });

  it('does not grant a stationary slide boost', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    settled(controller);
    for (let i = 0; i < 60; i++) controller.step(input({ slideHeld: true, slidePressed: i === 0 }), 1 / 60);
    expect(Math.abs(controller.snapshot().speed)).toBeLessThan(1);
  });

  it('uses material-specific rolling friction', () => {
    const snow = new PlayerController(new WorldGeometry([flat('snow', 6000, 'snow')]), { x: 100, y: 485 });
    const ice = new PlayerController(new WorldGeometry([flat('ice', 6000, 'ice')]), { x: 100, y: 485 });
    settled(snow);
    settled(ice);
    snow.groundSpeed = 300;
    ice.groundSpeed = 300;
    for (let i = 0; i < 30; i++) {
      snow.step(NEUTRAL_INPUT, 1 / 60);
      ice.step(NEUTRAL_INPUT, 1 / 60);
    }
    expect(snow.groundSpeed).toBeLessThan(ice.groundSpeed);
    expect(ice.groundSpeed).toBeGreaterThan(200);
  });

  it('skids harder when input opposes travel', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    settled(controller);
    controller.groundSpeed = 320;
    controller.step(input({ x: -1 }), 1 / 60);
    expect(controller.groundSpeed).toBeLessThan(320);
    expect(controller.snapshot().action).toBe('skid');
  });
});

describe('P02 slopes and seams', () => {
  it('gains speed downhill and preserves it across a smooth seam', () => {
    const world = new WorldGeometry([
      { id: 'a', points: [{ x: 0, y: 500 }, { x: 1000, y: 500 }, { x: 2000, y: 900 }], material: 'ice', branch: 'main' },
      { id: 'b', points: [{ x: 2000, y: 900 }, { x: 6000, y: 900 }], material: 'ice', branch: 'main' },
    ]);
    const controller = new PlayerController(world, { x: 100, y: 485 });
    settled(controller);
    let maxSpeed = 0;
    for (let i = 0; i < 600; i++) {
      controller.step(input({ x: 1 }), 1 / 60);
      maxSpeed = Math.max(maxSpeed, Math.abs(controller.groundSpeed));
    }
    expect(maxSpeed).toBeGreaterThan(360);
    expect(controller.surface?.id).toBe('b');
    expect(Number.isFinite(controller.pos.x)).toBe(true);
  });

  it('reverses cleanly at low speed on a slope', () => {
    const world = new WorldGeometry([
      { id: 'ramp', points: [{ x: 0, y: 800 }, { x: 1000, y: 500 }], material: 'snow', branch: 'main' },
    ]);
    const controller = new PlayerController(world, { x: 500, y: 650 });
    settled(controller);
    for (let i = 0; i < 90; i++) controller.step(input({ x: -1 }), 1 / 60);
    expect(controller.groundSpeed).toBeLessThan(0);
  });
});

describe('P03 loops', () => {
  function loopWorld(): WorldGeometry {
    const pts = loopPoints(1000, 500, 64, 40, 20);
    const start = pts[0];
    const end = pts[pts.length - 1];
    return new WorldGeometry([
      {
        id: 'entry',
        points: [{ x: 400, y: 200 }, { x: 700, y: 200 }, { x: 900, y: 500 }, { x: start.x, y: start.y }],
        material: 'ice',
        branch: 'main',
        links: [{ from: 'end', to: 'loop' }],
      },
      {
        id: 'loop',
        points: pts,
        material: 'ice',
        branch: 'loop1',
        links: [{ from: 'start', to: 'entry' }, { from: 'end', to: 'exit' }],
      },
      {
        id: 'exit',
        points: [{ x: end.x, y: end.y }, { x: 1300, y: 640 }, { x: 1800, y: 640 }],
        material: 'ice',
        branch: 'main',
      },
    ]);
  }

  it('completes a genuine contact-driven 340-degree loop at speed', () => {
    const world = loopWorld();
    const loopSurface = world.surfaces.get('loop')!;
    const controller = new PlayerController(world, { x: 450, y: 185 });
    settled(controller);
    controller.groundSpeed = 400;
    let maxLoopDistance = 0;
    let sawLoop = false;
    let reachedExit = false;
    for (let i = 0; i < 240; i++) {
      controller.step(input({ x: 1 }), 1 / 60);
      if (controller.surface?.id === 'loop') {
        sawLoop = true;
        maxLoopDistance = Math.max(maxLoopDistance, controller.surfaceDistance);
      }
      if (controller.surface?.id === 'exit') reachedExit = true;
    }
    expect(sawLoop).toBe(true);
    expect(maxLoopDistance).toBeGreaterThan(loopSurface.totalLength * 0.9);
    expect(reachedExit).toBe(true);
  });

  it('detaches safely when speed is too low instead of riding a rail', () => {
    const world = loopWorld();
    const controller = new PlayerController(world, { x: 450, y: 185 });
    settled(controller);
    const loop = world.surfaces.get('loop')!;
    const start = loop.sample(0);
    controller.surface = loop;
    controller.grounded = true;
    controller.surfaceDistance = 0;
    controller.groundSpeed = 540;
    controller.pos = { x: start.x + start.nx * 15, y: start.y + start.ny * 15 };
    let detached = false;
    for (let i = 0; i < 150; i++) {
      controller.step(input({ x: 1 }), 1 / 60);
      if (controller.eventsThisStep.some((e) => e.type === 'detach')) detached = true;
    }
    expect(detached).toBe(true);
    expect(Number.isFinite(controller.pos.y)).toBe(true);
  });
});

describe('P05 jump, dive and swim', () => {
  it('gives variable jump height from early release', () => {
    const world = new WorldGeometry([flat()]);
    const full = new PlayerController(world, { x: 100, y: 485 });
    const short = new PlayerController(world, { x: 100, y: 485 });
    settled(full);
    settled(short);
    full.step(input({ jumpPressed: true, jumpHeld: true }), 1 / 60);
    short.step(input({ jumpPressed: true, jumpHeld: true }), 1 / 60);
    short.step(input({ jumpReleased: true }), 1 / 60);
    let fullPeak = Number.POSITIVE_INFINITY;
    let shortPeak = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 60; i++) {
      full.step(input({ jumpHeld: true }), 1 / 60);
      short.step(NEUTRAL_INPUT, 1 / 60);
      fullPeak = Math.min(fullPeak, full.pos.y);
      shortPeak = Math.min(shortPeak, short.pos.y);
    }
    expect(fullPeak).toBeLessThan(shortPeak - 20);
  });

  it('allows one diagonal dive per aerial period with a fresh slide press', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    settled(controller);
    controller.step(input({ jumpPressed: true, jumpHeld: true }), 1 / 60);
    for (let i = 0; i < 8; i++) controller.step(input({ jumpHeld: true }), 1 / 60);
    controller.step(input({ slidePressed: true, slideHeld: true }), 1 / 60);
    const first = controller.snapshot();
    expect(first.diving).toBe(true);
    expect(Math.hypot(first.vx, first.vy)).toBeLessThanOrEqual(PHYSICS.diveResultantCap + 1);
    const after = controller.snapshot();
    controller.step(input({ slidePressed: true, slideHeld: true }), 1 / 60);
    expect(controller.vel.x).toBeCloseTo(after.vx, 0);
  });

  it('requires a fresh slide press if slide was held at take-off', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    settled(controller);
    controller.groundSpeed = 200;
    controller.step(input({ jumpPressed: true, jumpHeld: true, slideHeld: true }), 1 / 60);
    controller.step(input({ jumpHeld: true, slideHeld: true, slidePressed: true }), 1 / 60);
    expect(controller.diving).toBe(false);
    controller.step(input({ jumpHeld: true, slideReleased: true }), 1 / 60);
    controller.step(input({ jumpHeld: true, slidePressed: true, slideHeld: true }), 1 / 60);
    expect(controller.diving).toBe(true);
  });

  it('swims in all directions without oxygen and launches at the surface', () => {
    const water: WaterVolume[] = [{ id: 'w', x: 0, y: 400, width: 1200, height: 300 }];
    const world = new WorldGeometry([
      { id: 'floor', points: [{ x: 0, y: 700 }, { x: 1200, y: 700 }], material: 'rock', branch: 'main' },
    ]);
    const controller = new PlayerController(world, { x: 200, y: 500 }, water);
    for (let i = 0; i < 60; i++) controller.step(input({ x: 1, y: 1 }), 1 / 60);
    expect(controller.inWater).toBe(true);
    expect(controller.pos.x).toBeGreaterThan(200);
    expect(controller.pos.y).toBeGreaterThan(500);
    expect(Math.hypot(controller.vel.x, controller.vel.y)).toBeLessThanOrEqual(PHYSICS.swimSpeed * 1.25 + 1);
    for (let i = 0; i < 90; i++) controller.step(input({ x: 1, y: -1 }), 1 / 60);
    expect(controller.pos.y).toBeLessThan(450);
    controller.step(input({ x: 1, y: -1, jumpPressed: true, jumpHeld: true }), 1 / 60);
    expect(controller.inWater).toBe(false);
    expect(controller.vel.y).toBeLessThan(0);
  });
});

describe('P07 determinism and numerical safety', () => {
  it('produces identical snapshots for identical input streams', () => {
    const make = () => new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    const a = make();
    const b = make();
    const stream: ActionSnapshot[] = [];
    for (let i = 0; i < 240; i++) {
      stream.push(input({
        x: i < 120 ? 1 : i < 180 ? -1 : 0,
        jumpPressed: i === 40 || i === 150,
        jumpHeld: (i >= 40 && i < 70) || (i >= 150 && i < 165),
        slideHeld: i >= 90 && i < 130,
        slidePressed: i === 90,
      }));
    }
    for (const step of stream) {
      a.step(step, 1 / 60);
      b.step(step, 1 / 60);
    }
    expect(a.snapshot()).toEqual(b.snapshot());
  });

  it('never produces NaN over long input stress', () => {
    const controller = new PlayerController(new WorldGeometry([flat()]), { x: 100, y: 485 });
    for (let i = 0; i < 2000; i++) {
      controller.step(input({ x: i % 3 === 0 ? 1 : -1, jumpPressed: i % 97 === 0, slideHeld: i % 2 === 0 }), 1 / 60);
      const s = controller.snapshot();
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
    }
  });
});
