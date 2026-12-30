import Phaser from 'phaser';
import { services, currentRun, clearSavedRun, saveSafeProgress } from '../core/GameFlow';
import { button, clearUI, heading, panel, paragraph, uiRoot } from '../ui/dom';
import { openSettings } from '../ui/SettingsPanel';

export class PauseScene extends Phaser.Scene {
  private auto = false;
  private settingsClose: (() => void) | null = null;
  private parentScene = 'level';

  constructor() {
    super('pause');
  }

  create(data: { auto?: boolean }): void {
    this.auto = Boolean(data.auto);
    this.parentScene = this.scene.isActive('boss') ? 'boss' : 'level';
    this.buildMenu();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.settingsClose?.();
      clearUI();
    });
  }

  private buildMenu(): void {
    clearUI();
    const svc = services(this);
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, this.auto ? 'Paused — welcome back' : 'Paused', 1);
    paragraph(root, this.auto ? 'The game paused when it lost focus. Resume when you are ready.' : 'Timer, physics, enemies and music are frozen.', 'pp-help');
    const resume = (): void => {
      svc.audio.playSfx('sfx-confirm');
      this.scene.resume(this.parentScene);
      this.scene.stop();
    };
    button(root, 'Resume', resume, { primary: true });
    button(root, 'Settings', () => {
      this.settingsClose = openSettings(svc, () => {
        this.settingsClose = null;
        this.buildMenu();
      });
    });
    button(root, 'Restart attempt', () => this.confirmRestart());
    button(root, 'Save & return to title', () => this.confirmTitle());
    root.querySelector<HTMLButtonElement>('button')?.focus();
  }

  private confirmRestart(): void {
    clearUI();
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'Restart attempt?', 1);
    const run = currentRun(this);
    paragraph(root, run?.config.checkpointRespawn
      ? 'Easy mode restores your latest checkpoint, or the start if you have none.'
      : 'Standard mode resets this attempt and costs one life. Your remaining lives are kept.', 'pp-help');
    button(root, 'Confirm restart', () => {
      if (!run) return;
      const result = run.loseLife();
      if (result.gameOver) {
        clearSavedRun(this);
        this.scene.stop(this.parentScene);
        this.scene.start('gameover');
        return;
      }
      const anchor = run.getAnchor();
      saveSafeProgress(this, run, anchor?.x ?? 160, anchor?.y ?? 585);
      this.scene.stop(this.parentScene);
      if (run.data.phase === 'boss') this.scene.start('boss', { fromSave: true, anchorX: 16050, anchorY: 585 });
      else this.scene.start('level', { respawn: true });
    }, { primary: true });
    button(root, 'Cancel', () => this.buildMenu());
    root.querySelector<HTMLButtonElement>('button')?.focus();
  }

  private confirmTitle(): void {
    clearUI();
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'Return to title?', 1);
    paragraph(root, 'Your unfinished run is saved at the latest safe location.', 'pp-help');
    button(root, 'Save & title', () => {
      const run = currentRun(this);
      if (run) {
        const anchor = run.getAnchor();
        saveSafeProgress(this, run, anchor?.x ?? 160, anchor?.y ?? 585);
      }
      this.scene.stop(this.parentScene);
      this.scene.start('title');
    }, { primary: true });
    button(root, 'Cancel', () => this.buildMenu());
    root.querySelector<HTMLButtonElement>('button')?.focus();
  }

  override update(): void {
    const svc = services(this);
    const menu = svc.input.menuSnapshot();
    const active = document.activeElement as HTMLElement | null;
    if (menu.y !== 0 || menu.x !== 0) {
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.pp-overlay button'));
      if (buttons.length) {
        const index = buttons.indexOf(active as HTMLButtonElement);
        const dir = menu.y > 0 || menu.x > 0 ? 1 : -1;
        buttons[(index + dir + buttons.length) % buttons.length].focus();
      }
    }
    if (menu.confirm && active instanceof HTMLButtonElement) active.click();
    if (menu.back) {
      if (document.querySelector('.pp-panel') && this.settingsClose) {
        this.settingsClose();
        this.settingsClose = null;
        this.buildMenu();
      } else {
        this.scene.resume(this.parentScene);
        this.scene.stop();
      }
    }
  }
}