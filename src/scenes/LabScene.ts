import Phaser from 'phaser';
import { DEBUG_BUILD, FIXED_STEP_MS, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { PlayerController } from '../physics/controller';
import { SurfaceDef, WorldGeometry } from '../physics/surfaces';
import { loopPoints } from '../levels/loader';
import { LevelView } from './LevelView';
import { ExpandedLevel } from '../levels/loader';
import { services } from '../core/GameFlow';
import { button, clearUI, uiRoot } from '../ui/dom';

const STEP = FIXED_STEP_MS / 1000;

export class LabScene extends Phaser.Scene {
  private world!: WorldGeometry;
  private controller!: PlayerController;
  private player!: Phaser.GameObjects.Sprite;
  private debugText!: Phaser.GameObjects.Text;
  private debugGfx!: Phaser.GameObjects.Graphics;
  private accumulator = 0;
  private preset = 0;
  private stepping = false;
  private stepOnce = false;
  private platformTime = 0;
  private platformSprite!: Phaser.GameObjects.TileSprite;
  private invuln = 0;
  private health = 3;
  private lives = 5;

  private presets = [
    { name: 'Flat run / brake', x: 150, y: 585 },
    { name: 'Material slopes', x: 1450, y: 585 },
    { name: 'Halfpipe', x: 2650, y: 485 },
    { name: 'Loop entry', x: 3300, y: 265 },
    { name: 'Thin wall / convex', x: 4250, y: 585 },
    { name: 'Moving platform', x: 5100, y: 465 },
    { name: 'Water entry / exit', x: 5650, y: 460 },
    { name: 'Narrow slide gap', x: 4650, y: 585 },
  ];

  constructor() {
    super('lab');
  }

  create(): void {
    if (!DEBUG_BUILD) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Physics lab is developer-only.', {
        fontFamily: 'monospace', fontSize: '12px', color: '#f3fafc',
      }).setOrigin(0.5);
      button(uiRoot(), 'Title', () => this.scene.start('title'), { className: 'pp-hud-button' });
      return;
    }
    const loop = loopPoints(3600, 560, 80, 48, 20);
    const surfaces: SurfaceDef[] = [
      { id: 'lab-flat', points: [{ x: 0, y: 620 }, { x: 1200, y: 620 }], material: 'snow', branch: 'flat' },
      { id: 'lab-ice', points: [{ x: 1200, y: 620 }, { x: 1500, y: 620 }], material: 'ice', branch: 'flat' },
      { id: 'lab-slope', points: [{ x: 1500, y: 620 }, { x: 1900, y: 420 }, { x: 2400, y: 620 }], material: 'ice', branch: 'slope' },
      { id: 'lab-half-entry', points: [{ x: 2400, y: 620 }, { x: 2800, y: 520 }], material: 'rock', branch: 'half' },
      { id: 'lab-halfpipe', points: this.arc(2900, 520, 100, 180, 0, 24), material: 'ice', branch: 'half' },
      { id: 'lab-half-exit', points: [{ x: 3000, y: 520 }, { x: 3200, y: 620 }], material: 'rock', branch: 'half' },
      {
        id: 'lab-loop-entry',
        points: [{ x: 3200, y: 300 }, { x: 3300, y: 300 }, { x: 3500, y: 600 }, { x: loop[0].x, y: loop[0].y }],
        material: 'ice',
        branch: 'loop-entry',
        links: [{ from: 'end', to: 'lab-loop' }],
      },
      {
        id: 'lab-loop',
        points: loop,
        material: 'ice',
        branch: 'loop1',
        links: [{ from: 'start', to: 'lab-loop-entry' }, { from: 'end', to: 'lab-loop-exit' }],
      },
      {
        id: 'lab-loop-exit',
        points: [{ x: loop[loop.length - 1].x, y: loop[loop.length - 1].y }, { x: 4000, y: 640 }, { x: 4300, y: 640 }],
        material: 'ice',
        branch: 'loop-exit',
      },
      { id: 'lab-fallback', points: [{ x: 3300, y: 760 }, { x: 4200, y: 760 }], material: 'rock', branch: 'fallback' },
      { id: 'lab-convex', points: [{ x: 4300, y: 640 }, { x: 4450, y: 640 }, { x: 4550, y: 560 }, { x: 4650, y: 640 }], material: 'rock', branch: 'convex' },
      { id: 'lab-thin-wall', points: [{ x: 4450, y: 640 }, { x: 4450, y: 560 }], material: 'rock', branch: 'wall' },
      { id: 'lab-ceiling', points: [{ x: 5050, y: 596 }, { x: 4750, y: 596 }], material: 'rock', branch: 'gap' },
      { id: 'lab-gap-floor', points: [{ x: 4650, y: 640 }, { x: 5100, y: 640 }], material: 'rock', branch: 'gap' },
      { id: 'lab-platform', points: [{ x: 5200, y: 520 }, { x: 5360, y: 520 }], material: 'rock', branch: 'platform', oneWay: true, render: false },
      { id: 'lab-water-floor', points: [{ x: 5400, y: 740 }, { x: 6400, y: 740 }], material: 'rock', branch: 'water' },
      { id: 'lab-water-left', points: [{ x: 5400, y: 500 }, { x: 5400, y: 740 }], material: 'rock', branch: 'water' },
      { id: 'lab-water-right', points: [{ x: 6400, y: 740 }, { x: 6400, y: 500 }], material: 'rock', branch: 'water' },
      { id: 'lab-end', points: [{ x: 6400, y: 640 }, { x: 7000, y: 640 }], material: 'snow', branch: 'end' },
    ];
    this.world = new WorldGeometry(surfaces);
    const level: ExpandedLevel = {
      json: {
        schemaVersion: 1,
        id: 'physics-lab',
        title: 'Physics Lab',
        musicId: 'frostfall',
        bounds: { x: 0, y: 0, width: 7000, height: 900 },
        spawn: { x: 150, y: 585 },
        surfaces: [],
        water: [{ id: 'lab-water', x: 5400, y: 500, width: 1000, height: 240 }],
        gems: [],
        decor: [],
        timeOfDay: { startX: 0, endX: 1 },
      },
      surfaces,
      gems: [],
    };
    new LevelView(this, level, this.world).build();
    this.controller = new PlayerController(this.world, { x: 150, y: 585 }, level.json.water);
    this.player = this.add.sprite(150, 585, 'pebble', 'idle-0').setDepth(30).setOrigin(0.5, 0.55);
    this.player.play('pebble-idle');
    this.platformSprite = this.add.tileSprite(5280, 520, 160, 16, 'tile-rock').setDepth(14);
    this.debugGfx = this.add.graphics().setDepth(80);
    this.debugText = this.add.text(6, 6, '', {
      fontFamily: 'monospace', fontSize: '8px', color: '#f3fafc', backgroundColor: 'rgba(10,18,32,.78)',
      padding: { x: 5, y: 4 },
    }).setScrollFactor(0).setDepth(100);
    this.cameras.main.setBounds(0, 0, 7000, 900);
    button(uiRoot(), 'Back to game', () => this.scene.start('title'), { className: 'pp-hud-button' });
    this.input.keyboard?.on('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', this.onKey);
      clearUI();
    });
    this.selectPreset(0);
  }

  private arc(cx: number, cy: number, radius: number, from: number, to: number, steps: number): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
      points.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
    }
    return points;
  }

  private onKey = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') this.scene.start('title');
    if (event.code === 'KeyR') this.selectPreset(this.preset);
    if (event.code === 'KeyP') this.stepping = !this.stepping;
    if (event.code === 'KeyN') this.stepOnce = true;
    if (event.code === 'KeyH') {
      if (this.invuln <= 0) {
        this.health -= 1;
        this.invuln = 2;
        this.controller.applyHit(this.controller.pos.x - 40);
        if (this.health <= 0) {
          this.health = 3;
          this.lives -= 1;
          this.selectPreset(this.preset);
        }
      }
    }
    const index = Number(event.key) - 1;
    if (index >= 0 && index < this.presets.length) this.selectPreset(index);
  };

  private selectPreset(index: number): void {
    this.preset = index;
    const preset = this.presets[index];
    this.controller.resetTo(preset.x, preset.y);
    this.accumulator = 0;
  }

  override update(_time: number, delta: number): void {
    if (!DEBUG_BUILD) return;
    this.invuln = Math.max(0, this.invuln - delta / 1000);
    if (!this.stepping) {
      this.accumulator += Math.min(delta, 120);
      while (this.accumulator >= FIXED_STEP_MS) {
        this.fixedStep();
        this.accumulator -= FIXED_STEP_MS;
      }
    } else if (this.stepOnce) {
      this.fixedStep();
      this.stepOnce = false;
    }
    this.render(delta);
  }

  private fixedStep(): void {
    this.platformTime += STEP;
    const offset = Math.sin((this.platformTime / 4) * Math.PI * 2) * 50;
    this.world.setOffset('lab-platform', { x: 0, y: offset });
    this.platformSprite.setPosition(5280, 520 + offset);
    const input = services(this).input.snapshot();
    this.controller.step(input, STEP);
  }

  private render(_delta: number): void {
    const s = this.controller.snapshot();
    this.player.setPosition(s.x, s.y);
    this.player.setFlipX(s.facing < 0);
    this.player.setRotation(s.grounded ? s.surfaceAngle : s.diving ? Math.atan2(s.vy, Math.abs(s.vx) * s.facing) : 0);
    const anim = s.action === 'run' ? 'run' : s.action === 'slide' ? 'slide' : s.action === 'dive' ? 'dive' :
      s.action === 'swim' ? 'swim' : s.action === 'rise' ? 'jump' : s.action === 'fall' ? 'fall' :
        s.action === 'skid' ? 'skid' : s.action === 'hurt' ? 'hurt' : 'idle';
    if (this.player.anims.currentAnim?.key !== `pebble-${anim}`) this.player.play(`pebble-${anim}`, true);
    this.cameras.main.centerOn(s.x, s.y - 20);
    this.debugGfx.clear();
    this.debugGfx.lineStyle(1, 0x62dccd, 0.9);
    this.debugGfx.strokeCircle(s.x, s.y, s.radius);
    this.debugGfx.lineStyle(1, 0xf05257, 0.9);
    this.debugGfx.lineBetween(s.x, s.y, s.x + s.vx * 0.15, s.y + s.vy * 0.15);
    if (s.surfaceId) {
      const surface = this.world.surfaces.get(s.surfaceId);
      const sample = surface?.sample(s.surfaceDistance);
      if (sample) {
        const offset = this.world.offsetOf(s.surfaceId);
        this.debugGfx.lineStyle(2, 0xf3a244, 1);
        this.debugGfx.lineBetween(sample.x + offset.x, sample.y + offset.y,
          sample.x + offset.x + sample.nx * 18, sample.y + offset.y + sample.ny * 18);
        this.debugGfx.lineStyle(2, 0x62dccd, 1);
        this.debugGfx.lineBetween(sample.x + offset.x, sample.y + offset.y,
          sample.x + offset.x + sample.tx * 18, sample.y + offset.y + sample.ty * 18);
      }
    }
    const surface = s.surfaceId ? this.world.surfaces.get(s.surfaceId) : null;
    const sample = surface?.sample(s.surfaceDistance);
    this.debugText.setText([
      `PRESET ${this.preset + 1}/${this.presets.length}: ${this.presets[this.preset].name}`,
      `pos ${s.x.toFixed(1)}, ${s.y.toFixed(1)}  v ${s.vx.toFixed(1)}, ${s.vy.toFixed(1)}  speed ${s.speed.toFixed(1)}`,
      `state ${s.action}  grounded ${s.grounded}  sliding ${s.sliding}  dive ${s.diving}  water ${s.inWater}`,
      `surface ${s.surfaceId ?? '-'}  dist ${s.surfaceDistance.toFixed(1)}  angle ${(s.surfaceAngle * 180 / Math.PI).toFixed(1)}°`,
      `normal ${sample?.nx.toFixed(2)},${sample?.ny.toFixed(2)}  curvature ${sample?.curvature.toFixed(3)}`,
      `health ${this.health}  lives ${this.lives}  invuln ${this.invuln.toFixed(1)}  fps ${this.game.loop.actualFps.toFixed(0)}`,
      '1-8 preset · R reset · P pause-step · N step · H damage · Esc title',
    ]);
  }
}
