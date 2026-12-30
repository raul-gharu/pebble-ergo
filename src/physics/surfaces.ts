import { MaterialId } from '../config/physics';
import { Vec2, closestOnSegment, dot, normalize, vec } from './math';

/** Editable level surface. `points` are world-space pixels; playable side is the left normal. */
export interface SurfaceDef {
  id: string;
  points: Vec2[];
  material?: MaterialId;
  closed?: boolean;
  oneWay?: boolean;
  /** Route/branch id used for contact continuity at crossings. */
  branch?: string;
  /** False for decorative or hazard-only lines. */
  collide?: boolean;
  /** False for surfaces that must never become ground (spikes, hot machinery). */
  ground?: boolean;
  /** Draw solid terrain under this surface. */
  render?: boolean;
  /** Explicit continuity links at endpoints: "<surfaceId>:start|end". */
  links?: { from: 'start' | 'end'; to: string }[];
}

export interface SurfaceSample {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  /** Signed curvature: positive when the path bends toward the playable normal. */
  curvature: number;
  segment: number;
}

export class Surface {
  readonly id: string;
  readonly points: Vec2[];
  readonly material: MaterialId;
  readonly closed: boolean;
  readonly oneWay: boolean;
  readonly branch: string;
  readonly collide: boolean;
  readonly ground: boolean;
  readonly render: boolean;
  readonly links: { from: 'start' | 'end'; to: string }[];
  readonly lengths: number[] = [];
  readonly cumulative: number[] = [];
  readonly totalLength: number = 0;
  readonly tangents: Vec2[] = [];
  readonly normals: Vec2[] = [];
  readonly curvature: number[] = [];
  readonly neighbours: { start: Surface | null; end: Surface | null } = { start: null, end: null };

  constructor(def: SurfaceDef) {
    this.id = def.id;
    this.points = def.points.map((p) => ({ x: p.x, y: p.y }));
    this.material = def.material ?? 'snow';
    this.closed = def.closed ?? false;
    this.oneWay = def.oneWay ?? false;
    this.branch = def.branch ?? 'main';
    this.collide = def.collide ?? true;
    this.ground = def.ground ?? true;
    this.render = def.render ?? true;
    this.links = def.links ?? [];
    if (this.points.length < 2) throw new Error(`Surface ${this.id} needs at least two points`);
    let total = 0;
    for (let i = 0; i < this.points.length - 1; i++) {
      const a = this.points[i];
      const b = this.points[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 1e-6) throw new Error(`Surface ${this.id} has a zero-length segment at ${i}`);
      this.lengths.push(len);
      this.cumulative.push(total);
      total += len;
      const t = normalize({ x: b.x - a.x, y: b.y - a.y });
      this.tangents.push(t);
      this.normals.push({ x: t.y, y: -t.x });
    }
    if (this.closed) {
      const a = this.points[this.points.length - 1];
      const b = this.points[0];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      this.cumulative.push(total);
      total += len;
      const t = normalize({ x: b.x - a.x, y: b.y - a.y });
      this.tangents.push(t);
      this.normals.push({ x: t.y, y: -t.x });
      this.lengths.push(len);
    }
    this.totalLength = total;
    for (let i = 0; i < this.tangents.length; i++) {
      const prev = this.tangents[(i - 1 + this.tangents.length) % this.tangents.length];
      const next = this.tangents[i];
      const cross = prev.x * next.y - prev.y * next.x;
      const angle = Math.atan2(cross, dot(prev, next));
      const span = (this.lengths[i] + this.lengths[(i - 1 + this.lengths.length) % this.lengths.length]) / 2;
      // Positive when the path bends toward the playable left normal.
      const turn = this.normals[i].x * (next.x - prev.x) + this.normals[i].y * (next.y - prev.y);
      this.curvature.push(span > 1e-6 && turn !== 0 ? (Math.sign(turn) * Math.abs(angle)) / span : 0);
    }
    if (!this.closed) {
      this.curvature[0] = 0;
      this.curvature[this.curvature.length - 1] = 0;
    }
  }

  wrap(distance: number): number {
    if (this.closed) {
      const m = distance % this.totalLength;
      return m < 0 ? m + this.totalLength : m;
    }
    return distance;
  }

  sample(distance: number): SurfaceSample {
    const d = this.wrap(distance);
    let i = 0;
    while (i < this.lengths.length - 1 && this.cumulative[i + 1] <= d) i++;
    const local = Math.max(0, Math.min(this.lengths[i], d - this.cumulative[i]));
    const a = this.points[i];
    const t = this.tangents[i];
    const n = this.normals[i];
    return {
      x: a.x + t.x * local,
      y: a.y + t.y * local,
      tx: t.x,
      ty: t.y,
      nx: n.x,
      ny: n.y,
      curvature: this.curvature[i],
      segment: i,
    };
  }

  endPoint(which: 'start' | 'end'): Vec2 {
    return which === 'start' ? this.points[0] : this.points[this.points.length - 1];
  }
}

export interface QueryHit {
  surface: Surface;
  point: Vec2;
  normal: Vec2;
  distance: number;
  along: number;
  segment: number;
}

/** Spatial hash broadphase. Dynamic offsets let moving platforms share the same query path. */
export class WorldGeometry {
  readonly surfaces = new Map<string, Surface>();
  private readonly cellSize = 256;
  private readonly grid = new Map<string, Surface[]>();
  readonly offsets = new Map<string, Vec2>();

  constructor(defs: SurfaceDef[]) {
    for (const def of defs) {
      if (this.surfaces.has(def.id)) throw new Error(`Duplicate surface id ${def.id}`);
      this.surfaces.set(def.id, new Surface(def));
    }
    this.linkNeighbours();
    this.rebuild();
  }

  private linkNeighbours(): void {
    for (const surface of this.surfaces.values()) {
      for (const end of ['start', 'end'] as const) {
        const p = surface.endPoint(end);
        let best: Surface | null = null;
        let bestDot = 0.25;
        for (const other of this.surfaces.values()) {
          if (other === surface) continue;
          if (other.branch !== surface.branch) continue;
          for (const otherEnd of ['start', 'end'] as const) {
            const q = other.endPoint(otherEnd);
            if (Math.hypot(p.x - q.x, p.y - q.y) > 0.75) continue;
            const a = end === 'end' ? surface.tangents[surface.tangents.length - 1] : surface.tangents[0];
            const b = otherEnd === 'start' ? other.tangents[0] : other.tangents[other.tangents.length - 1];
            const dirA = end === 'end' ? a : { x: -a.x, y: -a.y };
            const dirB = otherEnd === 'start' ? b : { x: -b.x, y: -b.y };
            const alignment = dot(dirA, dirB);
            if (alignment > bestDot) {
              bestDot = alignment;
              best = other;
            }
          }
        }
        surface.neighbours[end] = best;
      }
      for (const link of surface.links) {
        const target = this.surfaces.get(link.to);
        if (target) surface.neighbours[link.from] = target;
      }
    }
  }

  rebuild(): void {
    this.grid.clear();
    for (const surface of this.surfaces.values()) {
      if (!surface.collide) continue;
      const cells = new Set<string>();
      for (let i = 0; i < surface.points.length - (surface.closed ? 0 : 1); i++) {
        const a = surface.points[i];
        const b = surface.points[(i + 1) % surface.points.length];
        const minX = Math.floor(Math.min(a.x, b.x) / this.cellSize);
        const maxX = Math.floor(Math.max(a.x, b.x) / this.cellSize);
        const minY = Math.floor(Math.min(a.y, b.y) / this.cellSize);
        const maxY = Math.floor(Math.max(a.y, b.y) / this.cellSize);
        for (let cx = minX; cx <= maxX; cx++) {
          for (let cy = minY; cy <= maxY; cy++) cells.add(`${cx},${cy}`);
        }
      }
      for (const key of cells) {
        const bucket = this.grid.get(key);
        if (bucket) bucket.push(surface);
        else this.grid.set(key, [surface]);
      }
    }
  }

  setOffset(id: string, offset: Vec2): void {
    this.offsets.set(id, offset);
  }

  offsetOf(id: string): Vec2 {
    return this.offsets.get(id) ?? { x: 0, y: 0 };
  }

  nearby(x: number, y: number, radius: number): Surface[] {
    const found = new Set<Surface>();
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = this.grid.get(`${cx},${cy}`);
        if (!bucket) continue;
        for (const surface of bucket) found.add(surface);
      }
    }
    return [...found];
  }

  /** Nearest contact on the playable side of nearby surfaces. */
  queryContact(x: number, y: number, radius: number, frontSideOnly = true): QueryHit | null {
    let best: QueryHit | null = null;
    for (const surface of this.nearby(x, y, radius + 32)) {
      const offset = this.offsetOf(surface.id);
      for (let i = 0; i < surface.points.length - (surface.closed ? 0 : 1); i++) {
        const a = {
          x: surface.points[i].x + offset.x,
          y: surface.points[i].y + offset.y,
        };
        const b = {
          x: surface.points[(i + 1) % surface.points.length].x + offset.x,
          y: surface.points[(i + 1) % surface.points.length].y + offset.y,
        };
        const { point, t } = closestOnSegment({ x, y }, a, b);
        const dx = x - point.x;
        const dy = y - point.y;
        const distance = Math.hypot(dx, dy);
        if (distance > radius + 1) continue;
        const n = surface.normals[i];
        const side = dx * n.x + dy * n.y;
        if (frontSideOnly && side < -0.5) continue;
        if (!best || distance < best.distance) {
          best = {
            surface,
            point,
            normal: distance > 1e-6 ? { x: dx / distance, y: dy / distance } : n,
            distance,
            along: surface.cumulative[i] + t * surface.lengths[i],
            segment: i,
          };
        }
      }
    }
    return best;
  }
}

export function surfaceDefsFromPoints(
  id: string,
  points: Vec2[],
  options: Partial<Omit<SurfaceDef, 'id' | 'points'>> = {},
): SurfaceDef {
  return { id, points, ...options };
}

export function arcPoints(cx: number, cy: number, radius: number, fromAngle: number, toAngle: number, steps: number): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = fromAngle + ((toAngle - fromAngle) * i) / steps;
    points.push(vec(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius));
  }
  return points;
}
