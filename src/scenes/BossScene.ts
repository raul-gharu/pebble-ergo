import Phaser from 'phaser';
import { DEBUG_BUILD, FIXED_STEP_MS, GAME_HEIGHT, GAME_WIDTH, MAX_CATCH_UP_STEPS } from '../config/game';
import { SFX } from '../audio/tracks';
import { ActionSnapshot, PlayerController, PlayerSnapshot } from '../physics/controller';
import { SurfaceDef, WorldGeometry } from '../physics/surfaces';
import { Boss, Projectile } from '../entities/Boss';
import { Rect, rectsOverlap } from '../entities/Enemy';
import { RunState } from '../systems/RunState';
import { clearSavedRun, currentRun, formatLives, formatTime, saveSafeProgress, services } from '../core/GameFlow';
import { getLevel } from '../levels/registry';
import { ExpandedLevel } from '../levels/loader';
import { LevelView } from './LevelView';
import { button, clearUI, dialogue, toast, uiRoot } from '../ui/dom';
import { TouchControls } from '../input/TouchControls';

const STEP_SECONDS = FIXED_STEP_MS / 1000;

export class BossScene extends Phaser.Scene {
  private run!: RunState;
  private world!: WorldGeometry;
  private controller!: PlayerController;
  private boss!: Boss;
  private player!: Phaser.GameObjects.Sprite;
  private bossSprite!: Phaser.GameObjects.Sprite;
  private projectileSprites = new Map<number, Phaser.GameObjects.Image>();
  private accumulator = 0;
  private elapsedSinceSave = 0;
  private touch: TouchControls | null = null;
  private hud!: {
    hearts: Phaser.GameObjects.Image[];
    lives: Phaser.GameObjects.Text;
    gems: Phaser.GameObjects.Text;
    score: Phaser.GameObjects.Text;
    time: Phaser.GameObjects.Text;
    boss: Phaser.GameObjects.Text;
  };
  private pauseButton: HTMLButtonElement | null = null;
  private completed = false;
  private deathHandled = false;
  private cameraX = 15700;
  private cameraY = 360;

  constructor() {
    super('boss');
  }

  create(data: { fromSave?: boolean; anchorX?: number; anchorY?: number }): void {
    const svc = services(this);
    // Scene instances are reused across retries; do not carry defeated/projectile
    // state into the fresh arena.
    this.completed = false;
    this.deathHandled = false;
    this.accumulator = 0;
    this.elapsedSinceSave = 0;
    this.projectileSprites.clear();
    this.run = currentRun(this) ?? new RunState('standard', 'frostfall-coast');
    const spawn = {
      x: Number.isFinite(data.anchorX) ? (data.anchorX as number) : 16050,
      y: Number.isFinite(data.anchorY) ? (data.anchorY as number) : 585,
    };
    const surfaces: SurfaceDef[] = [
      { id: 'arena-floor', points: [{ x: 15800, y: 640 }, { x: 17000, y: 640 }], material: 'rock', branch: 'arena' },
      { id: 'arena-left', points: [{ x: 15800, y: 360 }, { x: 15800, y: 640 }], material: 'rock', branch: 'arena' },
      { id: 'arena-right', points: [{ x: 17000, y: 640 }, { x: 17000, y: 360 }], material: 'rock', branch: 'arena' },
      { id: 'ledge-1', points: [{ x: 16050, y: 500 }, { x: 16300, y: 500 }], material: 'ice', branch: 'arena', oneWay: true },
      { id: 'ledge-2', points: [{ x: 16450, y: 460 }, { x: 16700, y: 460 }], material: 'ice', branch: 'arena', oneWay: true },
      { id: 'ledge-3', points: [{ x: 16760, y: 520 }, { x: 16920, y: 520 }], material: 'ice', branch: 'arena', oneWay: true },
    ];
    this.world = new WorldGeometry(surfaces);
    const base = getLevel('frostfall-coast');
    const arenaLevel: ExpandedLevel = {
      json: {
        ...base.json,
        bounds: { x: 15700, y: 300, width: 1300, height: 660 },
        water: [],
        decor: [],
        movingPlatforms: [],
        timeOfDay: { startX: 5000, endX: 15000 },
      },
      surfaces,
      gems: [],
    };
    new LevelView(this, arenaLevel, this.world).build();
    this.controller = new PlayerController(this.world, spawn, []);
    this.controller.resetTo(spawn.x, spawn.y);
    this.player = this.add.sprite(spawn.x, spawn.y, 'pebble', 'idle-0').setDepth(30).setOrigin(0.5, 0.55);
    this.player.play('pebble-idle');
    this.boss = new Boss(this.run.config);
    this.boss.hits = this.run.data.bossHits;
    this.bossSprite = this.add.sprite(this.boss.x, this.boss.y, 'blubber', 'normal').setDepth(26).setOrigin(0.5, 0.85);
    this.cameras.main.setBounds(15700, 300, 1300, 660);
    this.cameras.main.setScroll(this.cameraX, this.cameraY);
    this.buildHud();
    this.pauseButton = button(uiRoot(), 'Ⅱ', () => this.openPause(), {
      className: 'pp-hud-button',
      ariaLabel: 'Pause game',
    });
    this.touch = new TouchControls(svc.input, svc.settings);
    svc.touch = this.touch;
    svc.input.setEnabled(true);
    svc.input.clearEdges();
    svc.audio.playMusic('boss', this);
    dialogue('Captain Blubber', 'You brought a flipper to a drill fight?');
    this.time.delayedCall(2800, () => document.querySelectorAll('.pp-dialogue').forEach((el) => el.remove()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.onShutdown());
    this.events.on('resume', () => {
      svc.input.clearEdges();
      this.accumulator = 0;
      svc.audio.resumeMusic();
    });
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('blur', this.onWindowBlur);
    this.setupDebug();
  }

  private buildHud(): void {
    const style = {
      fontFamily: 'monospace',
      fontSize: `${Math.round(9 * services(this).settings.textScale)}px`,
      color: '#f3fafc',
      stroke: '#121e30',
      strokeThickness: 3,
    };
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
    const boss = this.add.text(GAME_WIDTH / 2, 4, 'CAPTAIN BLUBBER', { ...style, color: '#f05257' })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.hud = { hearts, lives, gems, score, time, boss };
  }

  override update(_time: number, delta: number): void {
    if (this.completed) return;
    const svc = services(this);
    if (svc.input.isPausePressed()) {
      this.openPause();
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
    this.run.tick(STEP_SECONDS);
    this.controller.step(input, STEP_SECONDS);
    const player = this.controller.snapshot();
    this.boss.update(STEP_SECONDS, player.x, player.y);
    this.handleBossCombat(player);
    this.handleProjectiles(player);
    if (this.run.data.hearts <= 0 || player.y > 900) this.handleDeath();
    if (this.deathHandled) return;
    if (this.boss.defeated && this.boss.defeatCountdown <= 0) this.completeVictory();
    this.elapsedSinceSave += STEP_SECONDS;
    if (this.elapsedSinceSave > 8) {
      this.elapsedSinceSave = 0;
      saveSafeProgress(this, this.run, 16050, 585);
    }
  }

  private handleBossCombat(player: PlayerSnapshot): void {
    const playerRect: Rect = {
      x: player.x - player.radius,
      y: player.y - player.radius,
      width: player.radius * 2,
      height: player.radius * 2,
    };
    const speed = Math.hypot(player.vx, player.vy);
    const validAttack = (player.action === 'slide' || player.action === 'dive' || player.action === 'fall') && speed > 90;
    if (this.boss.tryHit(playerRect, validAttack)) {
      this.run.registerBossHit();
      this.run.capturePhaseSnapshot(16050, 585);
      saveSafeProgress(this, this.run, 16050, 585);
      services(this).audio.playSfx(SFX.bossHit);
      toast(`Weak point hit ${this.boss.hits} / 5`, 1100);
      if (this.boss.hits >= 5) {
        this.run.awardBossDefeat();
        services(this).audio.playSfx(SFX.bossDown);
        this.controller.setVictory();
        dialogue('Captain Blubber', 'This is highly irregular! I demand a recount!');
      }
      return;
    }
    if (!this.boss.defeated && this.boss.state !== 'entrance' && rectsOverlap(playerRect, this.boss.bodyRect())) {
      if (this.run.damage(1)) {
        this.controller.applyHit(this.boss.x);
        services(this).audio.playSfx(SFX.hurt);
      }
    }
  }

  private handleProjectiles(player: PlayerSnapshot): void {
    const playerRect: Rect = {
      x: player.x - player.radius,
      y: player.y - player.radius,
      width: player.radius * 2,
      height: player.radius * 2,
    };
    for (const projectile of this.boss.projectiles) {
      let sprite = this.projectileSprites.get(projectile.id);
      if (!sprite) {
        sprite = this.add.image(projectile.x, projectile.y, projectile.kind === 'snowball' ? 'snowball' : 'shockwave')
          .setDepth(28);
        this.projectileSprites.set(projectile.id, sprite);
      }
      sprite.setPosition(projectile.x, projectile.y);
      sprite.rotation += 0.1;
      if (rectsOverlap(playerRect, {
        x: projectile.x - projectile.radius,
        y: projectile.y - projectile.radius,
        width: projectile.radius * 2,
        height: projectile.radius * 2,
      })) {
        if (this.run.damage(1)) {
          this.controller.applyHit(projectile.x);
          services(this).audio.playSfx(SFX.hurt);
        }
        projectile.life = 0;
        sprite.setVisible(false);
      }
    }
    const live = new Set(this.boss.projectiles.map((p) => p.id));
    for (const [id, sprite] of this.projectileSprites) {
      if (!live.has(id)) {
        sprite.destroy();
        this.projectileSprites.delete(id);
      }
    }
  }

  private completeVictory(): void {
    if (this.completed) return;
    this.completed = true;
    clearSavedRun(this);
    services(this).audio.stopAllSfx();
    services(this).audio.playMusic('victory', this);
    this.time.delayedCall(1800, () => this.scene.start('results'));
  }

  private handleDeath(): void {
    if (this.deathHandled) return;
    this.deathHandled = true;
    const result = this.run.loseLife();
    services(this).audio.stopAllSfx();
    if (result.gameOver) {
      clearSavedRun(this);
      this.time.delayedCall(600, () => this.scene.start('gameover'));
      return;
    }
    const anchor = this.run.getAnchor();
    saveSafeProgress(this, this.run, anchor?.x ?? this.levelSpawn().x, anchor?.y ?? this.levelSpawn().y);
    this.time.delayedCall(700, () => {
      this.deathHandled = false;
      if (this.run.data.phase === 'boss') this.scene.restart({ fromSave: true, anchorX: 16050, anchorY: 585 });
      else this.scene.start('level', { respawn: true });
    });
  }

  private levelSpawn(): { x: number; y: number } {
    return { x: 16050, y: 585 };
  }

  private render(_delta: number): void {
    const player = this.controller.snapshot();
    this.player.setPosition(player.x, player.y);
    this.player.setFlipX(player.facing < 0);
    if (player.grounded) this.player.setRotation(player.surfaceAngle);
    else if (player.diving) this.player.setRotation(Math.atan2(player.vy, Math.abs(player.vx) * player.facing));
    else if (player.inWater) this.player.setRotation(player.surfaceAngle);
    else this.player.setRotation(0);
    let animation = 'idle';
    if (player.action === 'run') animation = 'run';
    else if (player.action === 'slide') animation = 'slide';
    else if (player.action === 'dive') animation = 'dive';
    else if (player.action === 'rise') animation = 'jump';
    else if (player.action === 'fall') animation = 'fall';
    else if (player.action === 'hurt') animation = 'hurt';
    else if (player.action === 'victory') animation = 'victory';
    else if (player.action === 'defeat') animation = 'defeat';
    const key = `pebble-${animation}`;
    if (this.player.anims.currentAnim?.key !== key) this.player.play(key, true);
    if (animation === 'run') this.player.anims.timeScale = Math.max(0.6, Math.min(1.8, Math.abs(player.speed) / 160));
    else this.player.anims.timeScale = 1;
    this.player.setAlpha(this.run.isInvulnerable && Math.floor(this.run.data.elapsedMs / 80) % 2 === 0 ? 0.45 : 1);

    this.bossSprite.setPosition(this.boss.x, this.boss.y);
    this.bossSprite.setFlipX(this.boss.facing > 0);
    const frame = this.boss.state === 'recover' ? 'exposed' : this.boss.state === 'tell' ? 'tell' :
      this.boss.state === 'hurt' ? 'hurt' : this.boss.state === 'defeat' ? 'defeat' : 'normal';
    this.bossSprite.setFrame(frame);
    if (this.boss.vulnerable) {
      this.bossSprite.setTint(0xaaffee);
      if (!this.bossSprite.getData('weakRing')) {
        const ring = this.add.image(0, 0, 'gem').setDepth(27).setScale(2.5).setAlpha(0.5);
        this.bossSprite.setData('weakRing', ring);
      }
    } else {
      this.bossSprite.clearTint();
      const ring = this.bossSprite.getData('weakRing') as Phaser.GameObjects.Image | undefined;
      ring?.destroy();
      this.bossSprite.setData('weakRing', null);
    }
    const ring = this.bossSprite.getData('weakRing') as Phaser.GameObjects.Image | null;
    ring?.setPosition(this.boss.x, this.boss.y - 30);

    const midpoint = (player.x + this.boss.x) / 2;
    // Bias right enough to keep the drill rig's full silhouette in frame.
    const targetX = clamp(midpoint - GAME_WIDTH * 0.45, 15700, 17000 - GAME_WIDTH);
    // Keep the highest arena ledge below the HUD instead of framing it under the hearts.
    const targetY = clamp(player.y - GAME_HEIGHT * 0.72, 300, 960 - GAME_HEIGHT);
    this.cameraX += (targetX - this.cameraX) * 0.08;
    this.cameraY += (targetY - this.cameraY) * 0.08;
    this.cameras.main.setScroll(this.cameraX, this.cameraY);
    this.updateHud();
  }

  private updateHud(): void {
    for (let i = 0; i < this.hud.hearts.length; i++) {
      this.hud.hearts[i].setTexture(i < this.run.data.hearts ? 'heart' : 'heart-empty');
    }
    this.hud.lives.setText(formatLives(this.run));
    this.hud.gems.setText(String(this.run.data.pebbles));
    this.hud.score.setText(String(this.run.data.score).padStart(6, '0'));
    this.hud.time.setText(formatTime(this.run.data.elapsedMs));
    this.hud.boss.setText(`BLUBBER  ${'◆'.repeat(5 - this.boss.hits)}${'◇'.repeat(this.boss.hits)}`);
  }

  private openPause(): void {
    if (this.scene.isPaused() || this.completed) return;
    const svc = services(this);
    svc.input.clearEdges();
    saveSafeProgress(this, this.run, 16050, 585);
    svc.audio.pauseMusic();
    this.scene.launch('pause', { auto: false });
    this.scene.pause();
  }

  private onVisibility = (): void => {
    if (document.visibilityState === 'hidden') this.openPause();
  };

  private onWindowBlur = (): void => {
    if (this.scene.isActive()) this.openPause();
  };

  private onShutdown(): void {
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('blur', this.onWindowBlur);
    this.touch?.destroy();
    services(this).touch = null;
    this.pauseButton?.remove();
    clearUI();
  }

  private setupDebug(): void {
    if (!DEBUG_BUILD) return;
    (window as unknown as { __PEBBLE_DEBUG__?: unknown }).__PEBBLE_DEBUG__ = {
      scene: 'boss',
      getState: () => ({
        ...this.controller.snapshot(),
        phase: 'boss',
        boss: this.boss.snapshot(),
        hearts: this.run.data.hearts,
        lives: this.run.data.lives,
        score: this.run.data.score,
        pebbles: this.run.data.pebbles,
      }),
      spawn: (x: number, y: number) => this.controller.resetTo(x, y),
      setBossState: (state: Boss['state']) => {
        this.boss.state = state;
        this.boss.timer = state === 'recover' ? 99 : 5;
        if (state === 'recover') this.boss['hitRegisteredThisWindow'] = false;
      },
      hitBoss: () => {
        this.boss.state = 'recover';
        this.boss['hitRegisteredThisWindow'] = false;
        this.boss.tryHit(this.boss.weakRect(), true);
        this.run.registerBossHit();
      },
      kill: () => this.handleDeath(),
      complete: () => this.completeVictory(),
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export type { Projectile };