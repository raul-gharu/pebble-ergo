import { TRACKS } from '../audio/tracks';
import { IMAGES } from '../assets/manifest';
import { LevelJson, validateLevelShape } from './schema';
import { expandLevel } from './loader';
import { WorldGeometry } from '../physics/surfaces';

export function validateLevel(level: LevelJson): string[] {
  const errors = validateLevelShape(level);
  let expanded;
  let world: WorldGeometry | null = null;
  try {
    expanded = expandLevel(level);
    world = new WorldGeometry(expanded.surfaces);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'geometry construction failed');
    return errors;
  }
  const gemIds = new Set<string>();
  for (const gem of expanded.gems) {
    if (gemIds.has(gem.id)) errors.push(`duplicate expanded gem id ${gem.id}`);
    gemIds.add(gem.id);
  }
  if (expanded.gems.length < 100) errors.push(`level offers only ${expanded.gems.length} gems; need at least 100`);
  if (!TRACKS[level.musicId]) errors.push(`unknown music id ${level.musicId}`);
  for (const decor of level.decor ?? []) {
    if (decor.sprite !== 'waterfall' && !IMAGES[decor.sprite]) errors.push(`decor ${decor.id} references missing sprite ${decor.sprite}`);
  }
  const surfaceIds = new Set(world.surfaces.keys());
  for (const platform of level.movingPlatforms ?? []) {
    if (!surfaceIds.has(platform.surfaceId)) errors.push(`moving platform ${platform.id} missing surface ${platform.surfaceId}`);
    if (platform.period <= 0 || platform.amplitude < 0) errors.push(`moving platform ${platform.id} invalid motion`);
  }
  for (const hazard of level.hazards ?? []) {
    if (hazard.surfaceId && !surfaceIds.has(hazard.surfaceId)) {
      errors.push(`hazard ${hazard.id} missing surface ${hazard.surfaceId}`);
    }
  }
  const checkpoints = [...(level.checkpoints ?? [])].sort((a, b) => a.x - b.x);
  if (checkpoints.length < 2) errors.push('level needs two checkpoints');
  for (let i = 1; i < checkpoints.length; i++) {
    if (checkpoints[i].x <= checkpoints[i - 1].x) errors.push('checkpoints are not ordered');
  }
  if (!world.surfaces.has('loop-01')) errors.push('missing full loop');
  const branches = new Set([...world.surfaces.values()].map((s) => s.branch));
  if (!branches.has('upper') || !branches.has('lower')) errors.push('missing upper or lower route');
  // Connectivity: walk from the surface nearest spawn to a surface near the finish.
  const start = nearestSurface(world, level.spawn.x, level.spawn.y);
  const finishX = level.finishX ?? level.bounds.width - 200;
  const finish = nearestSurface(world, finishX, level.bounds.height / 2);
  if (!start) errors.push('spawn is not near any surface');
  if (!finish) errors.push('finish is not near any surface');
  if (start && finish) {
    const visited = new Set<string>([start.id]);
    const queue = [start];
    while (queue.length) {
      const current = queue.shift()!;
      for (const next of [current.neighbours.start, current.neighbours.end]) {
        if (next && !visited.has(next.id)) {
          visited.add(next.id);
          queue.push(next);
        }
      }
      // Crossing routes reconnect spatially even without a shared endpoint.
      for (const other of world.surfaces.values()) {
        if (visited.has(other.id)) continue;
        if (surfacesNear(current, other)) {
          visited.add(other.id);
          queue.push(other);
        }
      }
    }
    if (!visited.has(finish.id)) errors.push('no connected route from spawn to finish');
  }
  return errors;
}

function nearestSurface(world: WorldGeometry, x: number, y: number) {
  let best = null as ReturnType<WorldGeometry['surfaces']['get']> | null;
  let bestDistance = Infinity;
  for (const surface of world.surfaces.values()) {
    for (const point of surface.points) {
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = surface;
      }
    }
  }
  return bestDistance < 400 ? best : null;
}

function surfacesNear(
  a: NonNullable<ReturnType<typeof nearestSurface>>,
  b: NonNullable<ReturnType<typeof nearestSurface>>,
): boolean {
  for (const p of a.points) {
    for (const q of b.points) {
      if (Math.hypot(p.x - q.x, p.y - q.y) < 60) return true;
    }
  }
  return false;
}
