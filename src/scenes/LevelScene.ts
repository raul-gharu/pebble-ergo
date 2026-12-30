import Phaser from 'phaser';
import { DEBUG_BUILD, FIXED_STEP_MS, GAME_HEIGHT, GAME_WIDTH, MAX_CATCH_UP_STEPS } from '../config/game';
import { PHYSICS } from '../config/physics';
import { SFX } from '../audio/tracks';
import { ActionSnapshot, NEUTRAL_INPUT, PlayerController, PlayerSnapshot } from '../physics/controller';
import { WorldGeometry } from '../physics/surfaces';
import { getLevel } from '../levels/registry';
import { ExpandedLevel } from '../levels/loader';
import { LevelEnemyJson, LevelHazardJson } from '../levels/schema';
import { Enemy, Rect, rectsOverlap } from '../entities/Enemy';
import { RunState } from '../systems/RunState';
import { clearSavedRun, currentRun, formatLives, formatTime, saveSafeProgress, services, setRun } from '../core/GameFlow';
import { LevelView } from './LevelView';
import { button, clearUI, dialogue, toast, uiRoot } from '../ui/dom';
import { TouchControls } from '../input/TouchControls';
import { SeededRng } from '../util/SeededRng';

interface EnemyRuntime {
  def: LevelEnemyJson;
  entity: Enemy;
  sprite: Phaser.GameObjects.Sprite;
}

interface HazardRuntime {
  def: LevelHazardJson;
  sprite: Phaser.GameObjects.Image;
  state: 'idle' | 'warn' | 'fall' | 'broken';
  timer: number;
  baseY: number;
  triggered: boolean;
}

interface ChaseSnowball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sprite: Phaser.GameObjects.Image;
  warning: boolean;
  timer: number;
}

const STEP_SECONDS = FIXED_STEP_MS / 1000;

export class LevelScene extends Phaser.Scene {
  private level!: ExpandedLevel;
  private world!: WorldGeometry;
  private controller!: PlayerController;
  private view!: LevelView;
  private run!: RunState;
  private player!: Phaser.GameObjects.Sprite;
  private accumulator = 0;
  private elapsedSinceSave = 0;
  private gemSprites = new Map<string, Phaser.GameObjects.Image>();
  private healthSprites = new Map<string, Phaser.GameObjects.Image>();
  private checkpointSprites = new Map<string, Phaser.GameObjects.Image>();
  private enemies: EnemyRuntime[] = [];
  private hazards: HazardRuntime[] = [];
  private platformSprites = new Map<string, Phaser.GameObjects.TileSprite>();
  private chaseSnowballs: ChaseSnowball[] = [];
  private chaseSpawnTimer = 1;
  private chaseAutoX = 0;
  private cameraX = 0;
  private cameraY = 0;
  private rng = new SeededRng(2507);
  private shownTriggers = new Set<string>();
  private hud!: {
    hearts: Phaser.GameObjects.Image[];
    lives: Phaser.GameObjects.Text;
    gems: Phaser.GameObjects.Text;
    score: Phaser.GameObjects.Text;
    time: Phaser.GameObjects.Text;
    route: Phaser.GameObjects.Text;
  };
  private touch: TouchControls | null = null;
  private dying = false;
  private landAnimationTimer = 0;
  private slideLoopTimer = 0;
  private tutorialText: Phaser.GameObjects.Text | null = null;
  private tutorialTimer = 0;
  private pauseButton: HTMLButtonElement | null = null;

  constructor() {
    super('level');
  }

  create(data: { fromSave?: boolean; anchorX?: number; anchorY?: number; respawn?: boolean }): void {
    const svc = services(this);
    // Phaser reuses the Scene instance on restart; clear runtime collections and
    // trigger/death state left by the previous attempt.
    this.dying = false;
    this.accumulator = 0;
    this.elapsedSinceSave = 0;
    this.gemSprites.clear();
    this.healthSprites.clear();
    this.checkpointSprites.clear();
    this.platformSprites.clear();
    this.enemies = [];
    this.hazards = [];
    this.chaseSnowballs = [];
    this.chaseSpawnTimer = 1;
    this.chaseAutoX = 0;
    this.shownTriggers.clear();
    this.landAnimationTimer = 0;
    this.slideLoopTimer = 0;
    this.tutorialText = null;
    this.tutorialTimer = 0;
    this.rng = new SeededRng(2507);
    this.run = currentRun(this) ?? new RunState('standard', 'frostfall-coast');
    setRun(this, this.run);
    this.level = getLevel(this.run.data.levelId);
    this.world = new WorldGeometry(this.level.surfaces);
    this.view = new LevelView(this, this.level, this.world);
    this.view.build();

    let spawn = { x: this.level.json.spawn.x, y: this.level.json.spawn.y };
    if (data.fromSave && Number.isFinite(data.anchorX) && Number.isFinite(data.anchorY)) {
      spawn = { x: data.anchorX as number, y: data.anchorY as number };
    } else if (data.respawn) {
      const anchor = this.run.getAnchor();
      if (anchor) spawn = anchor;
      saveSafeProgress(this, this.run, spawn.x, spawn.y);
    }
    this.controller = new PlayerController(this.world, spawn, this.level.json.water ?? []);
    this.controller.resetTo(spawn.x, spawn.y);

    this.player = this.add.sprite(spawn.x, spawn.y, 'pebble', 'idle-0').setDepth(30).setOrigin(0.5, 0.55);
    this.player.play('pebble-idle');

    this.buildCollectibles();
    this.buildEnemies();
    this.buildHazards();
    this.buildPlatforms();
    this.buildHud();
    this.buildPauseButton();

    this.cameras.main.setBounds(
      this.level.json.bounds.x,
      this.level.json.bounds.y,
      this.level.json.bounds.width,
      this.level.json.bounds.height,
    );
    this.cameraX = clamp(spawn.x - GAME_WIDTH * 0.35, this.level.json.bounds.x, this.level.json.bounds.width - GAME_WIDTH);
    this.cameraY = clamp(spawn.y - GAME_HEIGHT * 0.62, this.level.json.bounds.y, this.level.json.bounds.height - GAME_HEIGHT);
    this.cameras.main.setScroll(this.cameraX, this.cameraY);

    if (this.run.data.phase === 'chase') {
      this.chaseAutoX = this.cameraX;
      svc.audio.playMusic('boss', this);
    } else {
      svc.audio.playMusic(this.level.json.musicId, this);
    }

    this.touch = new TouchControls(svc.input, svc.settings);
    svc.touch = this.touch;
    svc.input.setEnabled(true);
    svc.input.clearEdges();

    this.events.on('resume', () => {
      svc.input.clearEdges();
      this.accumulator = 0;
      svc.audio.resumeMusic();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.onShutdown());
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('blur', this.onWindowBlur);
    this.setupDebug();
  }

  private buildCollectibles(): void {
    for (const gem of this.level.gems) {
      if (this.run.data.collected.has(gem.id)) continue;
      const sprite = this.add.image(gem.x, gem.y, 'gem').setDepth(18);
      sprite.setData('baseY', gem.y);
      sprite.setData('phase', gem.x * 0.01);
      this.gemSprites.set(gem.id, sprite);
    }
    for (const pickup of this.level.json.health ?? []) {
      const sprite = this.add.image(pickup.x, pickup.y, 'heart').setDepth(18).setScale(1.2);
      this.healthSprites.set(pickup.id, sprite);
    }
    for (const checkpoint of this.level.json.checkpoints ?? []) {
      const active = this.run.data.checkpoints.has(checkpoint.id);
      const sprite = this.add.image(checkpoint.x, checkpoint.y, 'checkpoint').setDepth(16).setOrigin(0.5, 1);
      sprite.setTint(active ? 0x62dccd : 0x8aa0b5);
      this.checkpointSprites.set(checkpoint.id, sprite);
    }
  }

  private buildEnemies(): void {
    for (const def of this.level.json.enemies ?? []) {
      if (this.run.data.defeated.has(def.id)) continue;
      const entity = new Enemy(def.id, def.type, def.x, def.y, def.range ?? 120, def.water ?? false);
      const sprite = this.add.sprite(def.x, def.y, def.type, 'patrol').setDepth(22).setOrigin(0.5, 1);
      this.enemies.push({ def, entity, sprite });
    }
  }

  private buildHazards(): void {
    for (const def of this.level.json.hazards ?? []) {
      const key = def.type === 'icicle' ? 'icicle' : def.type === 'spikes' ? 'spikes' : 'tile-ice';
      const sprite = this.add.image(def.x, def.y, key).setDepth(19);
      if (def.type === 'spikes') sprite.setOrigin(0.5, 1).setDisplaySize(def.width ?? 32, 16);
      else if (def.type === 'icicle') sprite.setOrigin(0.5, 0);
      else sprite.setVisible(false);
      this.hazards.push({ def, sprite, state: 'idle', timer: 0, baseY: def.y, triggered: false });
    }
  }

  private buildPlatforms(): void {
    for (const platform of this.level.json.movingPlatforms ?? []) {
      const surface = this.world.surfaces.get(platform.surfaceId);
      if (!surface) continue;
      const start = surface.points[0];
      const end = surface.points[surface.points.length - 1];
      const width = Math.abs(end.x - start.x);
      const sprite = this.add.tileSprite((start.x + end.x) / 2, start.y, width, 16, 'tile-rock').setDepth(14);
      this.platformSprites.set(platform.id, sprite);
    }
  }

  private buildHud(): void {
    const svc = services(this);
    const style = { fontFamily: 'monospace', fontSize: `${Math.round(9 * svc.settings.textScale)}px`, color: '#f3fafc', stroke: '#121e30', strokeThickness: 3 };
    const hearts: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < this.run.config.maxHearts; i++) {
      hearts.push(this.add.image(10 + i * 15, 12, 'heart').setScrollFactor(0).setDepth(100));
    }
    this.add.image(12, 30, 'life').setScrollFactor(0).setDepth(100);
    const lives = this.add.text(24, 24, '', style).setScrollFactor(0).setDepth(100);
    this.add.image(58, 30, 'gem').setScrollFactor(0).setDepth(100);
    const gems = this.add.text(70, 24, '', style).setScrollFactor(0).setDepth(100);
    const score = this.add.text(118, 4, '', style).setScrollFactor(0).setDepth(100);
    const time = this.add.text(GAME_WIDTH - 58, 4, '', style).setScrollFactor(0).setDepth(100);
    const route = this.add.text(GAME_WIDTH / 2, 4, '', { ...style, color: '#e8fbff' }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
    this.hud = { hearts, lives, gems, score, time, route };
    this.updateHud();
  }

  private buildPauseButton(): void {
    this.pauseButton = button(uiRoot(), 'Ⅱ', () => this.openPause(false), {
      className: 'pp-hud-button',
      ariaLabel: 'Pause game',
    });
  }

  private updateHud(): void {
    for (let i = 0; i < this.hud.hearts.length; i++) {
      this.hud.hearts[i].setTexture(i < this.run.data.hearts ? 'heart' : 'heart-empty');
    }
    this.hud.lives.setText(formatLives(this.run));
    this.hud.gems.setText(String(this.run.data.pebbles));
    this.hud.score.setText(String(this.run.data.score).padStart(6, '0'));
    this.hud.time.setText(formatTime(this.run.data.elapsedMs));
    this.hud.route.setText(this.run.data.phase === 'chase' ? 'HARBOUR CHASE' : this.routeLabel());
  }

  private routeLabel(): string {
    const x = this.controller.pos.x;
    if (x < 3200) return 'Snowy Arrival';
    if (x < 6400) return 'Frozen Hills';
    if (x < 9600) return 'Crystal Caverns';
    if (x < 13600) return 'Glacial Ridge';
    return 'Harbour Approach';
  }

  override update(_time: number, delta: number): void {
    if (this.dying) return;
    const svc = services(this);
    if (svc.input.isPausePressed()) {
      this.openPause(false);
      return;
    }
    this.accumulator += Math.min(delta, 120);
    let steps = 0;
    while (this.accumulator >= FIXED_STEP_MS && steps < MAX_CATCH_UP_STEPS) {
      this.fixedStep(svc.input.snapshot());
      this.accumulator -= FIXED_STEP_MS;
      steps += 1;
    }
    if (steps === MAX_CATCH_UP_STEPS) this.accumulator = 0;
    this.render(delta);
  }

  private fixedStep(input: ActionSnapshot): void {
    if (this.run.data.phase === 'level' || this.run.data.phase === 'chase') this.run.tick(STEP_SECONDS);
    this.updatePlatforms();
    this.controller.step(input, STEP_SECONDS);
    this.handleControllerEvents();
    if (this.controller.sliding && Math.abs(this.controller.groundSpeed) > 60) {
      this.slideLoopTimer -= STEP_SECONDS;
      if (this.slideLoopTimer <= 0) {
        services(this).audio.playSfx(SFX.slide, { volume: 0.22, rate: 0.9 + Math.min(0.3, Math.abs(this.controller.groundSpeed) / 1500) });
        this.slideLoopTimer = 0.38;
      }
    } else {
      this.slideLoopTimer = 0;
    }

    const snapshot = this.controller.snapshot();
    if (this.run.data.phase === 'chase') this.updateChase(STEP_SECONDS);
    this.updateEnemies(STEP_SECONDS, snapshot);
    this.updateHazards(STEP_SECONDS, snapshot);
    this.collectItems(snapshot);
    this.checkCheckpoints(snapshot);
    this.checkTriggers(snapshot);
    this.handleCombat(snapshot);

    if (snapshot.y > this.level.json.bounds.height + 160 || this.run.data.hearts <= 0) this.handleDeath();
    if (this.dying) return;

    this.elapsedSinceSave += STEP_SECONDS;
    if (this.elapsedSinceSave >= 8) {
      this.elapsedSinceSave = 0;
      const safe = this.safeSaveAnchor();
      saveSafeProgress(this, this.run, safe.x, safe.y);
    }
    if (this.tutorialTimer > 0) {
      this.tutorialTimer -= STEP_SECONDS;
      if (this.tutorialTimer <= 0) this.tutorialText?.setVisible(false);
    }
  }

  private handleControllerEvents(): void {
    const svc = services(this);
    for (const event of this.controller.eventsThisStep) {
      if (event.type === 'jump') svc.audio.playSfx(SFX.jump);
      else if (event.type === 'dive') svc.audio.playSfx(SFX.dive);
      else if (event.type === 'splash') svc.audio.playSfx(SFX.splash);
      else if (event.type === 'land') {
        if (event.impact > 180) svc.audio.playSfx(SFX.slide, { volume: 0.4 });
        this.landAnimationTimer = 0.18;
      } else if (event.type === 'slideStart') svc.audio.playSfx(SFX.slide, { volume: 0.6 });
    }
  }

  private updatePlatforms(): void {
    const time = this.run.data.elapsedMs / 1000;
    for (const platform of this.level.json.movingPlatforms ?? []) {
      const wave = Math.sin((time / platform.period) * Math.PI * 2 + (platform.phase ?? 0));
      const offset = platform.axis === 'x' ? { x: wave * platform.amplitude, y: 0 } : { x: 0, y: wave * platform.amplitude };
      this.world.setOffset(platform.surfaceId, offset);
      const sprite = this.platformSprites.get(platform.id);
      const surface = this.world.surfaces.get(platform.surfaceId);
      if (sprite && surface) {
        const start = surface.points[0];
        const end = surface.points[surface.points.length - 1];
        sprite.setPosition((start.x + end.x) / 2 + offset.x, start.y + offset.y);
      }
    }
  }

  private updateEnemies(dt: number, player: PlayerSnapshot): void {
    for (const runtime of this.enemies) {
      if (runtime.entity.defeated) continue;
      runtime.entity.update(dt, player.x, player.y, this.run.config);
      const state = runtime.entity.state;
      runtime.sprite.setFrame(state === 'warn' ? 'warn' : state === 'attack' ? 'attack' : 'patrol');
      runtime.sprite.setFlipX(runtime.entity.dir > 0);
      runtime.sprite.setPosition(runtime.entity.x, runtime.entity.y);
      if (runtime.entity.type === 'aquabot') runtime.sprite.y += Math.sin(this.run.data.elapsedMs / 300) * 2;
    }
  }

  private updateHazards(dt: number, player: PlayerSnapshot): void {
    const playerRect = this.playerRect(player);
    for (const hazard of this.hazards) {
      if (hazard.def.type === 'icicle') {
        const near = Math.abs(player.x - hazard.def.x) < 190 && player.y > hazard.def.y;
        if (hazard.state === 'idle' && near) {
          hazard.state = 'warn';
          hazard.timer = 0.55 * this.run.config.tellWindowScale;
        }
        if (hazard.state === 'warn') {
          hazard.timer -= dt;
          hazard.sprite.x = hazard.def.x + Math.sin(this.run.data.elapsedMs / 25) * 2;
          if (hazard.timer <= 0) {
            hazard.state = 'fall';
            hazard.timer = 0;
          }
        } else if (hazard.state === 'fall') {
          hazard.timer += dt * 520;
          hazard.sprite.y += hazard.timer * dt;
          if (rectsOverlap(playerRect, this.hazardRect(hazard))) this.hurtPlayer(hazard.def.x);
          if (hazard.sprite.y > hazard.baseY + 300) {
            hazard.state = 'broken';
            hazard.sprite.setVisible(false);
            hazard.timer = 0;
          }
        } else if (hazard.state === 'broken') {
          hazard.timer += dt;
          if (hazard.timer > 4) {
            hazard.state = 'idle';
            hazard.sprite.setVisible(true);
            hazard.sprite.setPosition(hazard.def.x, hazard.baseY);
          }
        }
      } else if (hazard.def.type === 'spikes') {
        if (rectsOverlap(playerRect, this.hazardRect(hazard))) this.hurtPlayer(hazard.def.x);
      } else if (hazard.def.type === 'collapse') {
        const range = hazard.def.range ?? 130;
        if (!hazard.triggered && Math.abs(player.x - hazard.def.x) < range && Math.abs(player.y - hazard.def.y) < 70) {
          hazard.triggered = true;
          hazard.timer = 0.85 * this.run.config.tellWindowScale;
          toast('The ice is cracking!', 900);
        }
        if (hazard.triggered) {
          hazard.timer -= dt;
          if (hazard.timer <= 0 && hazard.state !== 'broken') {
            hazard.state = 'broken';
            hazard.timer = 1.1;
            services(this).audio.playSfx(SFX.bossHit, { volume: 0.4 });
            if (Math.abs(player.x - hazard.def.x) < range && Math.abs(player.y - hazard.def.y) < 70) {
              this.hurtPlayer(hazard.def.x);
            }
          }
          if (hazard.state === 'broken') {
            hazard.timer -= dt;
            if (hazard.timer <= 0) {
              hazard.triggered = false;
              hazard.state = 'idle';
            }
          }
        }
      }
    }
  }

  private hazardRect(hazard: HazardRuntime): Rect {
    if (hazard.def.type === 'spikes') {
      return { x: hazard.def.x - (hazard.def.width ?? 32) / 2, y: hazard.def.y - 16, width: hazard.def.width ?? 32, height: 16 };
    }
    if (hazard.def.type === 'icicle') {
      return { x: hazard.sprite.x - 6, y: hazard.sprite.y, width: 12, height: 30 };
    }
    return { x: hazard.def.x - 40, y: hazard.def.y - 20, width: 80, height: 30 };
  }

  private playerRect(player: PlayerSnapshot): Rect {
    return { x: player.x - player.radius, y: player.y - player.radius, width: player.radius * 2, height: player.radius * 2 };
  }

  private collectItems(player: PlayerSnapshot): void {
    const svc = services(this);
    for (const [id, sprite] of this.gemSprites) {
      if (!sprite.visible) continue;
      if (Math.hypot(player.x - sprite.x, player.y - sprite.y) < 22) {
        const result = this.run.collectGem(id);
        if (result.collected) {
          sprite.setVisible(false);
          svc.audio.playSfx(SFX.gem, { volume: 0.7 });
          if (result.extraLife) {
            svc.audio.playSfx(SFX.extraLife);
            toast('Extra life!', 1400);
          }
        }
      }
    }
    for (const [id, sprite] of this.healthSprites) {
      if (!sprite.visible) continue;
      if (Math.hypot(player.x - sprite.x, player.y - sprite.y) < 22) {
        if (this.run.heal(1)) {
          sprite.setVisible(false);
          svc.audio.playSfx(SFX.health);
        } else {
          // Collected at full health: keep it for later rather than wasting it.
          continue;
        }
        void id;
      }
    }
  }

  private checkCheckpoints(player: PlayerSnapshot): void {
    for (const checkpoint of this.level.json.checkpoints ?? []) {
      if (this.run.data.checkpoints.has(checkpoint.id)) continue;
      if (Math.abs(player.x - checkpoint.x) < 30 && Math.abs(player.y - checkpoint.y) < 60) {
        const activated = this.run.activateCheckpoint(checkpoint.id, checkpoint.x, checkpoint.y - 36);
        if (activated) {
          this.checkpointSprites.get(checkpoint.id)?.setTint(0x62dccd);
          services(this).audio.playSfx(SFX.checkpoint);
          toast(this.run.config.checkpointRespawn ? 'Checkpoint — respawn set' : 'Checkpoint — health restored', 1800);
          saveSafeProgress(this, this.run, checkpoint.x, checkpoint.y - 36);
        }
      }
    }
  }

  private checkTriggers(player: PlayerSnapshot): void {
    for (const trigger of this.level.json.triggers ?? []) {
      const inside = player.x >= trigger.x && player.x <= trigger.x + trigger.width &&
        player.y >= trigger.y && player.y <= trigger.y + trigger.height;
      if (!inside || this.shownTriggers.has(trigger.id)) continue;
      this.shownTriggers.add(trigger.id);
      if (trigger.kind === 'tutorial' && trigger.text) this.showTutorial(trigger.text);
      if (trigger.kind === 'route' && trigger.route) this.showTutorial(trigger.route);
      if (trigger.kind === 'finish' && this.run.data.phase === 'level') this.startChase();
      if (trigger.kind === 'boss' && this.run.data.phase === 'chase') this.startBoss();
    }
  }

  private showTutorial(text: string): void {
    if (this.tutorialText) this.tutorialText.destroy();
    this.tutorialText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 28, text, {
      fontFamily: 'monospace',
      fontSize: `${Math.round(9 * services(this).settings.textScale)}px`,
      color: '#f3fafc',
      stroke: '#121e30',
      strokeThickness: 2,
      backgroundColor: 'rgba(18,30,48,0.82)',
      padding: { x: 8, y: 5 },
      align: 'center',
      wordWrap: { width: GAME_WIDTH - 60 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(120);
    this.tutorialText.setY(32);
    this.tutorialTimer = 4;
  }

  private handleCombat(player: PlayerSnapshot): void {
    const playerRect = this.playerRect(player);
    const speed = Math.hypot(player.vx, player.vy);
    const attackMove = (player.action === 'slide' || player.action === 'dive') && speed > 110;
    for (const runtime of this.enemies) {
      if (runtime.entity.defeated) continue;
      const body = runtime.entity.bodyRect();
      if (!rectsOverlap(playerRect, body)) continue;
      const stomp = player.vy > 30 && playerRect.y + playerRect.height < body.y + 14;
      if (stomp || attackMove) {
        if (this.run.defeatEnemy(runtime.def.id)) {
          runtime.entity.defeat();
          runtime.sprite.setFrame('defeated');
          this.tweens.add({
            targets: runtime.sprite,
            alpha: 0,
            y: runtime.sprite.y - 12,
            duration: 300,
            onComplete: () => runtime.sprite.setVisible(false),
          });
          services(this).audio.playSfx(SFX.enemy);
        }
        if (stomp) this.controller.vel.y = -250;
      } else {
        this.hurtPlayer(runtime.entity.x);
      }
    }
    for (const runtime of this.enemies) {
      const danger = runtime.entity.dangerRect();
      if (danger && rectsOverlap(playerRect, danger)) this.hurtPlayer(runtime.entity.x);
    }
  }

  private hurtPlayer(sourceX: number): void {
    if (!this.run.damage(1)) return;
    this.controller.applyHit(sourceX);
    services(this).audio.playSfx(SFX.hurt);
    if (this.run.data.hearts <= 0) this.handleDeath();
  }

  private safeSaveAnchor(): { x: number; y: number } {
    const surface = this.controller.surface;
    if (surface && (surface.branch === 'loop1' || surface.id.startsWith('loop'))) {
      const anchor = this.run.getAnchor();
      return anchor ?? { x: this.level.json.spawn.x, y: this.level.json.spawn.y };
    }
    return this.controller.safeAnchor;
  }

  private handleDeath(): void {
    if (this.dying) return;
    this.dying = true;
    const result = this.run.loseLife();
    services(this).audio.stopAllSfx();
    if (result.gameOver) {
      clearSavedRun(this);
      this.time.delayedCall(500, () => this.scene.start('gameover'));
      return;
    }
    const anchor = this.run.getAnchor() ?? { x: this.level.json.spawn.x, y: this.level.json.spawn.y };
    saveSafeProgress(this, this.run, anchor.x, anchor.y);
    this.time.delayedCall(650, () => {
      this.dying = false;
      this.scene.restart({ respawn: true });
    });
  }

  private startChase(): void {
    this.run.data.phase = 'chase';
    this.chaseAutoX = this.cameraX;
    services(this).audio.playMusic('boss', this);
    dialogue('Captain Blubber', 'You call that waddling? Catch me if you can!');
    this.time.delayedCall(2600, () => document.querySelectorAll('.pp-dialogue').forEach((el) => el.remove()));
    this.showTutorial('Harbour chase — reach the drill rig!');
  }

  private startBoss(): void {
    this.run.data.phase = 'boss';
    this.run.capturePhaseSnapshot(16050, 585);
    saveSafeProgress(this, this.run, 16050, 585);
    this.scene.start('boss', { fromSave: true, anchorX: 16050, anchorY: 585 });
  }

  private updateChase(dt: number): void {
    const playerX = this.controller.pos.x;
    if (playerX > this.chaseAutoX + 120) this.chaseAutoX += 150 * dt;
    this.chaseSpawnTimer -= dt;
    if (this.chaseSpawnTimer <= 0) {
      this.chaseSpawnTimer = 1.4 / this.run.config.enemyAggression;
      const y = this.controller.pos.y - this.rng.range(30, 110);
      const sprite = this.add.image(this.cameraX + GAME_WIDTH + 30, y, 'snowball').setDepth(24);
      this.chaseSnowballs.push({
        x: this.cameraX + GAME_WIDTH + 30,
        y,
        vx: -this.rng.range(150, 210) * this.run.config.projectileSpeedScale,
        vy: -this.rng.range(30, 90),
        sprite,
        warning: true,
        timer: 0.6,
      });
    }
    const playerRect = this.playerRect(this.controller.snapshot());
    for (const ball of this.chaseSnowballs) {
      ball.timer -= dt;
      if (ball.warning) {
        ball.sprite.setAlpha(Math.sin(this.run.data.elapsedMs / 50) > 0 ? 1 : 0.25);
        if (ball.timer <= 0) {
          ball.warning = false;
          ball.sprite.setAlpha(1);
        }
        continue;
      }
      ball.vy += 300 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.sprite.setPosition(ball.x, ball.y);
      ball.sprite.rotation += dt * 5;
      if (rectsOverlap(playerRect, { x: ball.x - 8, y: ball.y - 8, width: 16, height: 16 })) {
        this.hurtPlayer(ball.x);
        ball.sprite.setVisible(false);
        ball.x = -9999;
      }
    }
    this.chaseSnowballs = this.chaseSnowballs.filter((ball) => {
      if (ball.x < this.cameraX - 80 || ball.y > 800 || ball.x === -9999) {
        ball.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  private render(delta: number): void {
    const snapshot = this.controller.snapshot();
    this.player.setPosition(snapshot.x, snapshot.y);
    this.player.setFlipX(snapshot.facing < 0);
    if (snapshot.grounded) {
      this.player.setRotation(snapshot.surfaceAngle);
    } else if (snapshot.diving) {
      this.player.setRotation(Math.atan2(snapshot.vy, Math.abs(snapshot.vx) * snapshot.facing));
    } else if (snapshot.inWater) {
      this.player.setRotation(snapshot.surfaceAngle);
    } else {
      this.player.setRotation(0);
    }
    const invulnerableBlink = this.run.isInvulnerable && Math.floor(this.run.data.elapsedMs / 80) % 2 === 0;
    this.player.setAlpha(invulnerableBlink ? 0.45 : 1);

    let animation = 'idle';
    if (snapshot.action === 'run') animation = 'run';
    else if (snapshot.action === 'skid') animation = 'skid';
    else if (snapshot.action === 'slide') animation = 'slide';
    else if (snapshot.action === 'dive') animation = 'dive';
    else if (snapshot.action === 'swim') animation = 'swim';
    else if (snapshot.action === 'rise') animation = 'jump';
    else if (snapshot.action === 'fall') animation = this.landAnimationTimer > 0 ? 'land' : 'fall';
    else if (snapshot.action === 'hurt') animation = 'hurt';
    else if (snapshot.action === 'defeat') animation = 'defeat';
    else if (snapshot.action === 'victory') animation = 'victory';
    const key = `pebble-${animation}`;
    if (this.player.anims.currentAnim?.key !== key) this.player.play(key, true);
    if (animation === 'run') this.player.anims.timeScale = Math.max(0.6, Math.min(1.8, Math.abs(snapshot.speed) / 160));
    else this.player.anims.timeScale = 1;
    this.landAnimationTimer = Math.max(0, this.landAnimationTimer - delta / 1000);

    for (const sprite of this.gemSprites.values()) {
      if (!sprite.visible) continue;
      const baseY = sprite.getData('baseY') as number;
      const phase = sprite.getData('phase') as number;
      if (!services(this).settings.reducedMotion) sprite.y = baseY + Math.sin(this.run.data.elapsedMs / 260 + phase) * 2;
    }
    this.updateCamera(snapshot, delta);
    const tod = this.level.json.timeOfDay;
    const progress = tod ? clamp((snapshot.x - tod.startX) / Math.max(1, tod.endX - tod.startX), 0, 1) : 0;
    this.view.update(this.cameraX, progress);
    this.updateHud();
  }

  private updateCamera(player: PlayerSnapshot, delta: number): void {
    const bounds = this.level.json.bounds;
    const lookAhead = clamp(Math.abs(player.vx) * 0.28, 45, 105) * player.facing;
    let targetX = player.x + lookAhead - GAME_WIDTH * 0.42;
    if (this.run.data.phase === 'chase') targetX = Math.max(targetX, this.chaseAutoX - 40);
    targetX = clamp(targetX, bounds.x, Math.max(bounds.x, bounds.width - GAME_WIDTH));
    let targetY = this.cameraY;
    const top = player.y - GAME_HEIGHT * 0.42;
    const bottom = player.y - GAME_HEIGHT * 0.68;
    if (this.cameraY + GAME_HEIGHT * 0.42 > player.y + 20) targetY = top;
    else if (this.cameraY + GAME_HEIGHT * 0.68 < player.y - 20) targetY = bottom;
    targetY = clamp(targetY, bounds.y, Math.max(bounds.y, bounds.height - GAME_HEIGHT));
    const smoothing = 1 - Math.pow(0.0008, delta / 1000);
    this.cameraX += (targetX - this.cameraX) * smoothing;
    this.cameraY += (targetY - this.cameraY) * smoothing;
    if (this.run.data.phase === 'chase') this.cameraX = Math.max(this.cameraX, this.chaseAutoX - 60);
    this.cameras.main.setScroll(this.cameraX, this.cameraY);
  }

  private openPause(auto: boolean): void {
    if (this.scene.isPaused() || this.dying) return;
    const svc = services(this);
    svc.input.clearEdges();
    const anchor = this.safeSaveAnchor();
    saveSafeProgress(this, this.run, anchor.x, anchor.y);
    svc.audio.pauseMusic();
    this.scene.launch('pause', { auto });
    this.scene.pause();
  }

  private onVisibility = (): void => {
    if (document.visibilityState === 'hidden') this.openPause(true);
  };

  private onWindowBlur = (): void => {
    if (this.scene.isActive()) this.openPause(true);
  };

  private onShutdown(): void {
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('blur', this.onWindowBlur);
    this.touch?.destroy();
    const svc = services(this);
    svc.touch = null;
    this.pauseButton?.remove();
    clearUI();
  }

  private setupDebug(): void {
    if (!DEBUG_BUILD) return;
    (window as unknown as { __PEBBLE_DEBUG__?: unknown }).__PEBBLE_DEBUG__ = {
      scene: 'level',
      getState: () => ({
        ...this.controller.snapshot(),
        phase: this.run.data.phase,
        hearts: this.run.data.hearts,
        lives: this.run.data.lives,
        score: this.run.data.score,
        pebbles: this.run.data.pebbles,
        elapsedMs: this.run.data.elapsedMs,
        collected: this.run.data.collected.size,
        checkpoints: [...this.run.data.checkpoints],
        route: this.routeLabel(),
        cameraX: this.cameraX,
        cameraY: this.cameraY,
      }),
      spawn: (x: number, y: number) => this.controller.resetTo(x, y),
      setPhase: (phase: 'level' | 'chase' | 'boss') => {
        this.run.data.phase = phase;
      },
      startChase: () => this.startChase(),
      startBoss: () => this.startBoss(),
      addGems: (count: number) => {
        for (let i = 0; i < count; i++) this.run.collectGem(`debug-gem-${i}`);
      },
      heal: () => {
        this.run.data.hearts = this.run.config.maxHearts;
      },
      kill: () => this.handleDeath(),
      openLab: () => this.scene.start('lab'),
      input: (partial: Partial<ActionSnapshot>) => {
        this.controller.step({ ...NEUTRAL_INPUT, ...partial }, STEP_SECONDS);
      },
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export { PHYSICS };