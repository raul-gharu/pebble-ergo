import { LevelJson } from './schema';
import { SurfaceDef } from '../physics/surfaces';
import { Vec2 } from '../physics/math';

export interface ExpandedGem {
  id: string;
  x: number;
  y: number;
}

export interface ExpandedLevel {
  json: LevelJson;
  surfaces: SurfaceDef[];
  gems: ExpandedGem[];
}

export function arcPoints(cx: number, cy: number, radius: number, fromDeg: number, toDeg: number, steps: number): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((fromDeg + ((toDeg - fromDeg) * i) / steps) * Math.PI) / 180;
    points.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return points;
}

/**
 * Loop points travel bottom -> right -> top -> left -> bottom so the left normal
 * points into the loop. `gapDegrees` leaves an escape opening at the bottom.
 */
export function loopPoints(cx: number, cy: number, radius: number, steps: number, gapDegrees = 0): Vec2[] {
  const points: Vec2[] = [];
  // Enter at the bottom heading east; leave a small escape gap after the left wall.
  const start = 90;
  const end = -270 + gapDegrees;
  for (let i = 0; i <= steps; i++) {
    const a = ((start + ((end - start) * i) / steps) * Math.PI) / 180;
    points.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return points;
}

export function expandLevel(json: LevelJson): ExpandedLevel {
  const surfaces: SurfaceDef[] = json.surfaces.map((s) => ({
    id: s.id,
    points: s.points.map(([x, y]) => ({ x, y })),
    material: s.material,
    closed: s.closed,
    oneWay: s.oneWay,
    branch: s.branch,
    collide: s.collide,
    ground: s.ground,
    render: s.render,
    links: s.links,
  }));
  for (const arc of json.arcs ?? []) {
    surfaces.push({
      id: arc.id,
      points: arcPoints(arc.cx, arc.cy, arc.radius, arc.from, arc.to, arc.steps),
      material: arc.material,
      branch: arc.branch,
      oneWay: arc.oneWay,
      ground: arc.ground,
      render: arc.render,
      links: arc.links,
    });
  }
  const gems: ExpandedGem[] = (json.gems ?? []).map((g) => ({ ...g }));
  for (const line of json.gemLines ?? []) {
    for (let i = 0; i < line.count; i++) {
      const t = line.count === 1 ? 0.5 : i / (line.count - 1);
      const arc = line.arc ?? 0;
      gems.push({
        id: `${line.id}-${i}`,
        x: line.x1 + (line.x2 - line.x1) * t,
        y: line.y1 + (line.y2 - line.y1) * t - Math.sin(Math.PI * t) * arc,
      });
    }
  }
  return { json, surfaces, gems };
}
