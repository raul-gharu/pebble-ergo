import { MaterialId } from '../config/physics';

export interface LevelSurfaceJson {
  id: string;
  points: [number, number][];
  material?: MaterialId;
  closed?: boolean;
  oneWay?: boolean;
  branch?: string;
  collide?: boolean;
  ground?: boolean;
  render?: boolean;
  links?: { from: 'start' | 'end'; to: string }[];
}

/** Sampled circular arc; `from`/`to` are degrees in screen space (y down). */
export interface LevelArcJson {
  id: string;
  cx: number;
  cy: number;
  radius: number;
  from: number;
  to: number;
  steps: number;
  material?: MaterialId;
  branch?: string;
  oneWay?: boolean;
  ground?: boolean;
  render?: boolean;
  links?: { from: 'start' | 'end'; to: string }[];
}

export interface GemLineJson {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  count: number;
  arc?: number;
}

export interface LevelEnemyJson {
  id: string;
  type: 'frostbot' | 'snowhopper' | 'aquabot';
  x: number;
  y: number;
  range?: number;
  water?: boolean;
}

export interface LevelHazardJson {
  id: string;
  type: 'icicle' | 'spikes' | 'collapse';
  x: number;
  y: number;
  width?: number;
  surfaceId?: string;
  range?: number;
}

export interface LevelCheckpointJson {
  id: string;
  x: number;
  y: number;
}

export interface LevelTriggerJson {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'tutorial' | 'route' | 'finish' | 'boss' | 'music';
  text?: string;
  route?: string;
}

export interface MovingPlatformJson {
  id: string;
  surfaceId: string;
  axis: 'x' | 'y';
  amplitude: number;
  period: number;
  phase?: number;
}

export interface LevelDecorJson {
  id: string;
  sprite: string;
  x: number;
  y: number;
  layer?: number;
  scale?: number;
  flipX?: boolean;
}

export interface LevelJson {
  schemaVersion: number;
  id: string;
  title: string;
  musicId: string;
  bounds: { x: number; y: number; width: number; height: number };
  spawn: { x: number; y: number };
  surfaces: LevelSurfaceJson[];
  arcs?: LevelArcJson[];
  water?: { id: string; x: number; y: number; width: number; height: number }[];
  gems?: { id: string; x: number; y: number }[];
  gemLines?: GemLineJson[];
  enemies?: LevelEnemyJson[];
  hazards?: LevelHazardJson[];
  health?: { id: string; x: number; y: number }[];
  checkpoints?: LevelCheckpointJson[];
  triggers?: LevelTriggerJson[];
  decor?: LevelDecorJson[];
  movingPlatforms?: MovingPlatformJson[];
  finishX?: number;
  bossEntryX?: number;
  chase?: { startX: number; arenaX: number; endX: number; snowballRate: number };
  timeOfDay?: { startX: number; endX: number };
  parallax?: { id: string; factor: number; y: number; height: number }[];
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateLevelShape(data: unknown): string[] {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') return ['level is not an object'];
  const level = data as Partial<LevelJson>;
  if (level.schemaVersion !== 1) errors.push(`unsupported schemaVersion ${String(level.schemaVersion)}`);
  if (!level.id || typeof level.id !== 'string') errors.push('missing id');
  if (!level.title || typeof level.title !== 'string') errors.push('missing title');
  if (!level.musicId || typeof level.musicId !== 'string') errors.push('missing musicId');
  if (!level.bounds || !isFiniteNumber(level.bounds.width) || !isFiniteNumber(level.bounds.height)) {
    errors.push('invalid bounds');
  }
  if (!level.spawn || !isFiniteNumber(level.spawn.x) || !isFiniteNumber(level.spawn.y)) errors.push('invalid spawn');
  if (!Array.isArray(level.surfaces) || level.surfaces.length === 0) errors.push('no surfaces');
  const ids = new Set<string>();
  const checkId = (id: string, kind: string): void => {
    if (!id) errors.push(`${kind} missing id`);
    else if (ids.has(id)) errors.push(`duplicate id ${id}`);
    else ids.add(id);
  };
  for (const surface of level.surfaces ?? []) {
    checkId(surface.id, 'surface');
    if (!Array.isArray(surface.points) || surface.points.length < 2) errors.push(`surface ${surface.id} needs >=2 points`);
    for (const point of surface.points ?? []) {
      if (!Array.isArray(point) || !isFiniteNumber(point[0]) || !isFiniteNumber(point[1])) {
        errors.push(`surface ${surface.id} has non-finite point`);
      }
    }
    for (const link of surface.links ?? []) {
      if (link.from !== 'start' && link.from !== 'end') errors.push(`surface ${surface.id} bad link`);
    }
  }
  for (const arc of level.arcs ?? []) {
    checkId(arc.id, 'arc');
    if (![arc.cx, arc.cy, arc.radius, arc.from, arc.to, arc.steps].every(isFiniteNumber)) {
      errors.push(`arc ${arc.id} has non-finite values`);
    }
    if (arc.steps < 2 || arc.steps > 256) errors.push(`arc ${arc.id} steps out of range`);
  }
  for (const volume of level.water ?? []) {
    checkId(volume.id, 'water');
    if (volume.width <= 0 || volume.height <= 0) errors.push(`water ${volume.id} invalid size`);
  }
  for (const gem of level.gems ?? []) {
    checkId(gem.id, 'gem');
    if (!isFiniteNumber(gem.x) || !isFiniteNumber(gem.y)) errors.push(`gem ${gem.id} invalid position`);
  }
  for (const line of level.gemLines ?? []) {
    checkId(line.id, 'gemLine');
    if (line.count < 1 || line.count > 200) errors.push(`gemLine ${line.id} invalid count`);
  }
  for (const enemy of level.enemies ?? []) checkId(enemy.id, 'enemy');
  for (const hazard of level.hazards ?? []) checkId(hazard.id, 'hazard');
  for (const checkpoint of level.checkpoints ?? []) checkId(checkpoint.id, 'checkpoint');
  for (const pickup of level.health ?? []) checkId(pickup.id, 'health');
  for (const trigger of level.triggers ?? []) checkId(trigger.id, 'trigger');
  const surfaceIds = new Set((level.surfaces ?? []).map((s) => s.id).concat((level.arcs ?? []).map((a) => a.id)));
  for (const surface of level.surfaces ?? []) {
    for (const link of surface.links ?? []) {
      if (!surfaceIds.has(link.to)) errors.push(`surface ${surface.id} links to missing ${link.to}`);
    }
  }
  return errors;
}