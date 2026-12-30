import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { DifficultyId } from '../config/difficulty';
import { currentRun, newRun, restoreRun, services, setRun } from '../core/GameFlow';
import { button, clearUI, heading, panel, paragraph, uiRoot } from '../ui/dom';
import { openSettings } from '../ui/SettingsPanel';
import { toast } from '../ui/dom';

export class TitleScene extends Phaser.Scene {
  private settingsClose: (() => void) | null = null;
  private menuButtons: HTMLButtonElement[] = [];
  private navCooldown = 0;

  constructor() {
    super('title');
  }

  create(): void {
    const svc = services(this);
    svc.audio.playMusic('title', this);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg-sky').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setScrollFactor(0);
    const mountains = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-mountains').setOrigin(0).setScrollFactor(0);
    const glacier = this.add.tileSprite(0, 40, GAME_WIDTH, GAME_HEIGHT - 40, 'bg-glacier').setOrigin(0).setScrollFactor(0);
    this.add.image(0, GAME_HEIGHT, 'bg-foreground').setOrigin(0, 1).setDisplaySize(GAME_WIDTH, 70).setScrollFactor(0);
    this.add.image(GAME_WIDTH / 2, 52, 'logo').setScrollFactor(0).setScale(0.85);
    const pebble = this.add.sprite(300, 196, 'pebble', 'idle-0').setOrigin(0.5, 1).setScale(1.5);
    pebble.play('pebble-idle');
    this.add.image(360, 176, 'spire').setOrigin(0.5, 1).setScale(0.8);
    this.add.image(380, 190, 'ice-arch').setOrigin(0.5, 1).setScale(0.65);

    if (!svc.settings.reducedMotion) {
      this.tweens.add({ targets: pebble, y: 193, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.time.addEvent({
        delay: 50,
        loop: true,
        callback: () => {
          mountains.tilePositionX += 0.08;
          glacier.tilePositionX += 0.2;
        },
      });
    }

    this.buildMenu();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.settingsClose?.();
      clearUI();
    });
  }

  private buildMenu(): void {
    clearUI();
    const svc = services(this);
    const saved = svc.save.loadRun();
    const menu = document.createElement('div');
    menu.className = 'pp-title-menu';
    uiRoot().appendChild(menu);
    this.menuButtons = [];
    const add = (label: string, onClick: () => void, primary = false): void => {
      const b = button(menu, label, onClick, { primary });
      this.menuButtons.push(b);
    };
    add('New Game', () => this.showNewGame(saved !== null), true);
    if (saved) {
      add(`Continue (${saved.difficulty === 'easy' ? 'Easy' : 'Standard'})`, () => {
        const run = restoreRun(saved);
        setRun(this, run);
        svc.audio.playSfx('sfx-confirm');
        if (saved.phase === 'boss') this.scene.start('boss', { fromSave: true, anchorX: saved.anchorX, anchorY: saved.anchorY });
        else this.scene.start('level', { fromSave: true, anchorX: saved.anchorX, anchorY: saved.anchorY });
      });
    }
    add('Settings', () => {
      this.settingsClose = openSettings(svc, () => {
        this.settingsClose = null;
        this.buildMenu();
      });
    });
    add('Controls & accessibility', () => this.showHelp());
    if (!svc.save.available) toast('Local storage is unavailable: Continue and settings will not persist.', 5000);
    this.menuButtons[0]?.focus();
  }

  private showNewGame(hasSave: boolean): void {
    clearUI();
    const svc = services(this);
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'Choose difficulty', 1);
    paragraph(root,
      'Standard: 3 hearts, 5 lives, full-level reset on defeat, checkpoints heal once. Easy: 5 hearts, unlimited lives, checkpoint respawn, gentler enemies.',
      'pp-help');
    if (hasSave) {
      paragraph(root, 'Starting a new game will replace your saved unfinished run.', 'pp-help');
    }
    const choose = (difficulty: DifficultyId): void => {
      const run = newRun(this, difficulty);
      svc.audio.playSfx('sfx-confirm');
      if (svc.save.loadIntroSeen()) this.scene.start('level', { runId: run.data.runId });
      else this.scene.start('intro', { runId: run.data.runId });
    };
    const rowEl = document.createElement('div');
    rowEl.className = 'pp-row';
    root.appendChild(rowEl);
    button(rowEl, 'Standard', () => choose('standard'), { primary: true });
    button(rowEl, 'Easy', () => choose('easy'));
    button(root, 'Back', () => this.buildMenu());
    root.querySelector<HTMLButtonElement>('button')?.focus();
  }

  private showHelp(): void {
    clearUI();
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'How to play', 1);
    paragraph(root,
      'Run, jump and belly-slide through Frostfall Coast. Hold Shift while moving to slide; release to stand when there is headroom. Press Shift once in the air for a diagonal dive. Bounce on enemies or hit them at speed. Collect gemstones, find two checkpoints, then chase Captain Blubber to the harbour arena. Hit his exposed weak point five times.',
      '');
    paragraph(root,
      'Keyboard: arrows/WASD, Space jump, Shift slide/dive, Esc pause. Gamepad: D-pad or left stick, south button jump, west button slide, Start pause. Touch controls appear on touch devices and can be enabled in Settings. Resume saves at safe locations and is approximate, not frame-perfect.',
      'pp-help');
    button(root, 'Back', () => this.buildMenu(), { primary: true });
    root.querySelector<HTMLButtonElement>('button')?.focus();
  }

  override update(_time: number, delta: number): void {
    if (this.settingsClose) return;
    this.navCooldown -= delta;
    const menu = services(this).input.menuSnapshot();
    const active = document.activeElement as HTMLElement | null;
    if (this.navCooldown <= 0 && (Math.abs(menu.y) > 0.5 || Math.abs(menu.x) > 0.5)) {
      const direction = menu.y > 0.5 || menu.x > 0.5 ? 1 : -1;
      const buttons = this.menuButtons.length ? this.menuButtons : Array.from(document.querySelectorAll<HTMLButtonElement>('.pp-panel button'));
      if (buttons.length) {
        const index = buttons.indexOf(active as HTMLButtonElement);
        const next = buttons[(index + direction + buttons.length) % buttons.length];
        next.focus();
        this.navCooldown = 220;
      }
    }
    if (menu.confirm && active instanceof HTMLButtonElement) active.click();
    if (menu.back && document.querySelector('.pp-overlay')) this.buildMenu();
    if (currentRun(this) && this.scene.isActive('title')) {
      // Keep registry intact; New Game is the only path that replaces it.
    }
  }
}