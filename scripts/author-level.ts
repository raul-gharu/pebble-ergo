/**
 * Reproducible authoring helper for Frostfall Coast. The committed level.json is
 * the editable source of truth; rerun this only when intentionally regenerating.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { LevelJson, LevelSurfaceJson, LevelArcJson, GemLineJson } from '../src/levels/schema';
import { loopPoints } from '../src/levels/loader';

const surfaces: LevelSurfaceJson[] = [];
const arcs: LevelArcJson[] = [];
const gemLines: GemLineJson[] = [];

function line(
  id: string,
  points: [number, number][],
  options: Partial<Omit<LevelSurfaceJson, 'id' | 'points'>> = {},
): void {
  surfaces.push({ id, points, ...options });
}

function gems(id: string, x1: number, y1: number, x2: number, y2: number, count: number, arc = 0): void {
  gemLines.push({ id, x1, y1, x2, y2, count, arc });
}

const main = { branch: 'main' } as const;
const upper = { branch: 'upper' } as const;
const lower = { branch: 'lower' } as const;

// --- Main route: Frostfall Express -----------------------------------------
line('main-01', [[0, 620], [700, 620], [900, 600], [1200, 560], [1500, 560], [1800, 620], [2400, 620]], { ...main, material: 'snow' });
line('main-02', [[2400, 620], [2800, 640], [3200, 650], [3600, 620]], { ...main, material: 'ice' });
line('main-03', [[3600, 620], [3750, 620]], { ...main, material: 'ice' });
arcs.push({ id: 'halfpipe-01', cx: 3850, cy: 620, radius: 20, from: 180, to: 0, steps: 12, material: 'ice', branch: 'main' });
line('main-04', [[3950, 620], [4200, 560], [4500, 500]], { ...main, material: 'snow' });
const loop = loopPoints(4860, 636, 64, 40, 20);
const loopStart = loop[0];
const loopEnd = loop[loop.length - 1];
line('loop-entry', [[4500, 500], [4600, 640], [4750, 700], [Number(loopStart.x.toFixed(3)), Number(loopStart.y.toFixed(3))]], { ...main, material: 'ice', links: [{ from: 'end', to: 'loop-01' }] });
surfaces.push({
  id: 'loop-01',
  points: loop.map((p) => [Number(p.x.toFixed(3)), Number(p.y.toFixed(3))]),
  material: 'ice',
  branch: 'loop1',
  links: [{ from: 'start', to: 'loop-entry' }, { from: 'end', to: 'loop-exit' }],
});
line('loop-exit', [[Number(loopEnd.x.toFixed(3)), Number(loopEnd.y.toFixed(3))], [4900, 700], [5200, 700], [5600, 660], [6000, 620], [6400, 620]], { ...main, material: 'ice' });
line('main-06', [[6400, 620], [6700, 600], [7000, 600], [7300, 640], [7600, 640], [8000, 620], [8400, 620]], { ...main, material: 'crystal' });
line('main-07', [[8400, 620], [8800, 640], [9200, 620], [9600, 620], [10000, 580], [10400, 580], [10800, 640], [11200, 640], [11800, 620], [12400, 620], [13000, 600], [13600, 620]], { ...main, material: 'snow' });
line('main-08', [[13600, 620], [14200, 640], [14800, 620], [15400, 620], [16000, 640], [16600, 640], [17000, 640]], { ...main, material: 'rock' });
// Slide-gap ceiling: authored right-to-left so the playable normal points down.
line('slide-ceiling', [[9650, 596], [9350, 596]], { branch: 'main', material: 'rock' });
// Solid harbour machinery blocks (closed convex loops, outside is playable).
line('harbour-block-01', [[14380, 560], [14520, 560]], { branch: 'harbour', material: 'rock', oneWay: true });
line('harbour-block-02', [[15620, 574], [15780, 574]], { branch: 'harbour', material: 'rock', oneWay: true });

line('moving-01', [[9900, 520], [10120, 520]], { branch: 'platform', material: 'rock', oneWay: true, render: false });
line('moving-02', [[11280, 500], [11520, 500]], { branch: 'platform', material: 'rock', oneWay: true, render: false });

// --- Upper route: Glacier Heights ------------------------------------------
line('upper-01', [[1500, 536], [1700, 470], [2200, 470]], { ...upper, material: 'snow' });
line('upper-02', [[2200, 470], [2600, 450], [3000, 470]], { ...upper, material: 'ice' });
line('upper-03', [[3200, 440], [3500, 440]], { ...upper, material: 'ice', oneWay: true });
line('upper-04', [[3700, 400], [4000, 400]], { ...upper, material: 'ice', oneWay: true });
line('upper-bypass', [[4500, 476], [4700, 400], [5100, 400], [5200, 676]], { ...upper, material: 'snow' });
line('upper-05', [[6400, 596], [6600, 470], [7200, 450], [7600, 480], [8000, 596]], { ...upper, material: 'crystal' });
line('upper-06', [[9600, 596], [9800, 440], [10800, 420], [11400, 440], [11800, 596]], { ...upper, material: 'ice' });
line('upper-07', [[13000, 576], [13200, 450], [14000, 460], [14200, 616]], { ...upper, material: 'snow' });

// --- Lower route: Sapphire Depths ------------------------------------------
line('lower-01', [[900, 600], [1100, 700], [1600, 720], [2000, 700], [2400, 620]], { ...lower, material: 'rock' });
line('lower-02', [[3200, 680], [3400, 780], [4200, 800], [4600, 780], [5200, 700]], { ...lower, material: 'rock' });
line('lower-03', [[6400, 620], [6600, 720], [6900, 800], [7600, 820], [8300, 800], [8600, 720], [8800, 640]], { ...lower, material: 'crystal' });
line('lower-04', [[10400, 580], [10600, 720], [11400, 740], [11800, 620]], { ...lower, material: 'rock' });
line('lower-05', [[13000, 600], [13200, 740], [14000, 760], [14200, 640]], { ...lower, material: 'rock' });

// --- Collectibles -----------------------------------------------------------
gems('g-arrival', 300, 575, 900, 575, 10);
gems('g-hills-intro', 1100, 520, 1800, 520, 10, 30);
gems('g-descent', 2450, 585, 3300, 660, 14);
gems('g-halfpipe', 3720, 560, 3980, 560, 12, 90);
gems('g-loop-low', 4300, 740, 5200, 740, 14);
gems('g-cavern', 5600, 575, 7000, 555, 16);
gems('g-cavern-2', 7200, 590, 8400, 575, 14);
gems('g-ridge', 8600, 590, 10000, 535, 16, 24);
gems('g-ridge-2', 10200, 535, 11800, 575, 16);
gems('g-harbour', 12200, 575, 14800, 575, 18, 20);
gems('g-upper-1', 1650, 425, 3000, 425, 14, 20);
gems('g-upper-2', 3200, 395, 4000, 355, 12, 24);
gems('g-bypass', 4600, 450, 5100, 355, 10, 30);
gems('g-upper-3', 6550, 500, 7700, 430, 14, 24);
gems('g-upper-4', 9750, 460, 11400, 385, 16, 20);
gems('g-lower-1', 1050, 665, 2050, 665, 12, 24);
gems('g-lower-2', 3350, 745, 4700, 745, 16, 24);
gems('g-water', 6750, 770, 8500, 770, 18, 30);
gems('g-lower-3', 10550, 680, 11500, 690, 12);
const explicitGems: { id: string; x: number; y: number }[] = [];
// Two hidden pockets: behind the frozen waterfall and inside the crystal alcove.
for (let i = 0; i < 8; i++) explicitGems.push({ id: `secret-falls-${i}`, x: 5850 + i * 22, y: 500 - (i % 3) * 18 });
for (let i = 0; i < 8; i++) explicitGems.push({ id: `secret-alcove-${i}`, x: 7160 + i * 22, y: 400 - (i % 3) * 16 });

const level: LevelJson = {
  schemaVersion: 1,
  id: 'frostfall-coast',
  title: 'Frostfall Coast',
  musicId: 'frostfall',
  bounds: { x: 0, y: 0, width: 17000, height: 960 },
  spawn: { x: 160, y: 585 },
  surfaces,
  arcs,
  water: [{ id: 'water-sapphire', x: 6500, y: 740, width: 2400, height: 190 }],
  gemLines,
  gems: explicitGems,
  enemies: [
    { id: 'enemy-frostbot-01', type: 'frostbot', x: 2850, y: 610, range: 150 },
    { id: 'enemy-hopper-01', type: 'snowhopper', x: 5560, y: 580, range: 120 },
    { id: 'enemy-frostbot-02', type: 'frostbot', x: 7390, y: 600, range: 120 },
    { id: 'enemy-aqua-01', type: 'aquabot', x: 7580, y: 790, range: 240, water: true },
    { id: 'enemy-hopper-02', type: 'snowhopper', x: 10360, y: 540, range: 130 },
    { id: 'enemy-frostbot-03', type: 'frostbot', x: 12580, y: 580, range: 150 },
    { id: 'enemy-aqua-02', type: 'aquabot', x: 8240, y: 790, range: 180, water: true },
  ],
  hazards: [
    { id: 'icicle-01', type: 'icicle', x: 6940, y: 500 },
    { id: 'icicle-02', type: 'icicle', x: 7100, y: 480 },
    { id: 'spikes-01', type: 'spikes', x: 10720, y: 626, width: 70 },
    { id: 'spikes-02', type: 'spikes', x: 15220, y: 606, width: 80 },
    { id: 'collapse-01', type: 'collapse', x: 7230, y: 620, surfaceId: 'main-06', range: 130 },
    { id: 'collapse-02', type: 'collapse', x: 11050, y: 626, surfaceId: 'main-07', range: 130 },
  ],
  health: [
    { id: 'health-01', x: 3050, y: 420 },
    { id: 'health-02', x: 7160, y: 380 },
    { id: 'health-03', x: 10920, y: 380 },
    { id: 'health-04', x: 13300, y: 700 },
  ],
  checkpoints: [
    { id: 'checkpoint-1', x: 8000, y: 585 },
    { id: 'checkpoint-2', x: 11800, y: 585 },
  ],
  triggers: [
    { id: 'tut-slide', x: 900, y: 500, width: 500, height: 160, kind: 'tutorial', text: 'Hold Shift to belly slide on ice' },
    { id: 'tut-dive', x: 2300, y: 480, width: 500, height: 180, kind: 'tutorial', text: 'In the air, press Shift to dive' },
    { id: 'tut-loop', x: 4250, y: 480, width: 450, height: 200, kind: 'tutorial', text: 'Build speed for the loop — or take the high bypass' },
    { id: 'tut-water', x: 6500, y: 640, width: 400, height: 200, kind: 'tutorial', text: 'Swim freely. Jump at the surface to launch out' },
    { id: 'tut-gap', x: 9250, y: 500, width: 450, height: 160, kind: 'tutorial', text: 'Low gap ahead — hold slide' },
    { id: 'route-upper', x: 1500, y: 400, width: 300, height: 220, kind: 'route', route: 'Glacier Heights' },
    { id: 'route-lower', x: 3200, y: 700, width: 300, height: 200, kind: 'route', route: 'Sapphire Depths' },
    { id: 'finish', x: 15000, y: 480, width: 80, height: 200, kind: 'finish', text: 'Harbour gate' },
    { id: 'boss-entry', x: 16600, y: 480, width: 80, height: 220, kind: 'boss' },
  ],
  decor: [
    { id: 'arch-01', sprite: 'ice-arch', x: 1100, y: 560, layer: 0 },
    { id: 'spire-01', sprite: 'spire', x: 2100, y: 620, layer: 0 },
    { id: 'waterfall-01', sprite: 'waterfall', x: 5880, y: 470, layer: 0 },
    { id: 'crystal-01', sprite: 'crystal-cluster', x: 6650, y: 600, layer: 0 },
    { id: 'crystal-02', sprite: 'crystal-cluster', x: 7700, y: 640, layer: 0 },
    { id: 'ruin-01', sprite: 'ruin', x: 7350, y: 820, layer: 0 },
    { id: 'ruin-02', sprite: 'ruin', x: 8050, y: 800, layer: 0 },
    { id: 'crane-01', sprite: 'crane', x: 14500, y: 560, layer: 0 },
    { id: 'crane-02', sprite: 'crane', x: 15850, y: 560, layer: 0 },
    { id: 'colony-01', sprite: 'penguin-colony', x: 2500, y: 620, layer: -1 },
  ],
  movingPlatforms: [
    { id: 'platform-01', surfaceId: 'moving-01', axis: 'y', amplitude: 48, period: 4.2 },
    { id: 'platform-02', surfaceId: 'moving-02', axis: 'x', amplitude: 70, period: 5.1, phase: 1.2 },
  ],
  finishX: 15000,
  bossEntryX: 16600,
  chase: { startX: 15000, arenaX: 16600, endX: 17000, snowballRate: 1.4 },
  timeOfDay: { startX: 5000, endX: 15000 },
  parallax: [
    { id: 'sky', factor: 0, y: 0, height: 240 },
    { id: 'mountains', factor: 0.1, y: 60, height: 160 },
    { id: 'glacier', factor: 0.25, y: 100, height: 150 },
    { id: 'cliffs', factor: 0.45, y: 130, height: 130 },
    { id: 'foreground', factor: 0.65, y: 180, height: 80 },
  ],
};

mkdirSync('src/levels/frostfall-coast', { recursive: true });
writeFileSync('src/levels/frostfall-coast/level.json', JSON.stringify(level, null, 2));
console.info(`Wrote ${surfaces.length} surfaces, ${gemLines.length} gem lines, ${explicitGems.length} secret gems.`);
